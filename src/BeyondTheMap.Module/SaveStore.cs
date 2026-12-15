using System.Text;
using System.Text.Json;
using MatGame.Sdk;
using Npgsql;
using NpgsqlTypes;

namespace BeyondTheMap.Module;

internal sealed record SaveGame(JsonElement? State, int Rings, bool Won, long Revision)
{
    internal const int MaxStateBytes = 64 * 1024;
    internal bool IsValid() => State is { ValueKind: JsonValueKind.Object } data
        && Encoding.UTF8.GetByteCount(data.GetRawText()) <= MaxStateBytes
        && Rings is >= 0 and <= 3 && (!Won || Rings == 3) && Revision >= 0;
}

internal sealed class SaveStore(string connectionString, IGameAccounts accounts) : IAsyncDisposable
{
    private readonly NpgsqlDataSource database = NpgsqlDataSource.Create(connectionString);

    public async Task InitializeAsync(CancellationToken ct)
    {
        await using var command = database.CreateCommand("""
            CREATE SCHEMA IF NOT EXISTS beyondthemap;
            CREATE TABLE IF NOT EXISTS beyondthemap."SaveGame" (
                "AccountId" bigint PRIMARY KEY,
                "State" json NOT NULL,
                "Rings" integer NOT NULL CHECK ("Rings" BETWEEN 0 AND 3),
                "Won" boolean NOT NULL CHECK (NOT "Won" OR "Rings" = 3),
                "Revision" bigint NOT NULL DEFAULT 1,
                "CreateDate" timestamptz NOT NULL DEFAULT now(),
                "UpdateDate" timestamptz NOT NULL DEFAULT now()
            );
            """);
        await command.ExecuteNonQueryAsync(ct);
    }

    public async Task<SaveGame> ReadAsync(long accountId, CancellationToken ct)
    {
        await using var command = database.CreateCommand("""
            SELECT "State", "Rings", "Won", "Revision" FROM beyondthemap."SaveGame" WHERE "AccountId" = $1
            """);
        command.Parameters.AddWithValue(accountId);
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) return new SaveGame(null, 0, false, 0);
        return new SaveGame(JsonSerializer.Deserialize<JsonElement>(reader.GetString(0)),
            reader.GetInt32(1), reader.GetBoolean(2), reader.GetInt64(3));
    }

    // Null means the account disappeared. Zero means another browser changed the same save.
    public async Task<long?> WriteAsync(long accountId, SaveGame save, CancellationToken ct)
    {
        await using var connection = await database.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await LockAccountAsync(connection, accountId, ct);
        if (await accounts.FindAsync(accountId, ct) is null) return null;

        var sql = save.Revision == 0
            ? """
              INSERT INTO beyondthemap."SaveGame" ("AccountId", "State", "Rings", "Won")
              VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING "Revision"
              """
            : """
              UPDATE beyondthemap."SaveGame"
                 SET "State" = $2, "Rings" = $3, "Won" = $4, "Revision" = "Revision" + 1, "UpdateDate" = now()
               WHERE "AccountId" = $1 AND "Revision" = $5 RETURNING "Revision"
              """;
        await using var command = new NpgsqlCommand(sql, connection, transaction);
        command.Parameters.AddWithValue(accountId);
        command.Parameters.AddWithValue(NpgsqlDbType.Json, save.State!.Value.GetRawText());
        command.Parameters.AddWithValue(save.Rings);
        command.Parameters.AddWithValue(save.Won);
        if (save.Revision != 0) command.Parameters.AddWithValue(save.Revision);
        var result = await command.ExecuteScalarAsync(ct);
        await transaction.CommitAsync(ct);
        return result is long revision ? revision : 0;
    }

    public async Task<GameProfile?> ProfileAsync(long accountId, CancellationToken ct)
    {
        await using var command = database.CreateCommand("""
            SELECT "Rings", "Won" FROM beyondthemap."SaveGame" WHERE "AccountId" = $1
            """);
        command.Parameters.AddWithValue(accountId);
        await using var reader = await command.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) return null;
        var rings = reader.GetInt32(0);
        return reader.GetBoolean(1)
            ? new GameProfile(5, "Den Kartografen besiegt")
            : new GameProfile(1 + rings, $"{rings} von 3 Ringen gefunden");
    }

    public async Task<long[]> OverviewAsync(CancellationToken ct)
    {
        await using var command = database.CreateCommand("""
            SELECT CASE WHEN "Won" THEN 4 ELSE "Rings" END, count(*) FROM beyondthemap."SaveGame" GROUP BY 1
            """);
        await using var reader = await command.ExecuteReaderAsync(ct);
        var counts = new long[5];
        while (await reader.ReadAsync(ct)) counts[reader.GetInt32(0)] = reader.GetInt64(1);
        return counts;
    }

    public async Task DeleteAsync(long accountId, CancellationToken ct)
    {
        await using var connection = await database.OpenConnectionAsync(ct);
        await using var transaction = await connection.BeginTransactionAsync(ct);
        await LockAccountAsync(connection, accountId, ct);
        await using var command = new NpgsqlCommand("""
            DELETE FROM beyondthemap."SaveGame" WHERE "AccountId" = $1
            """, connection, transaction);
        command.Parameters.AddWithValue(accountId);
        await command.ExecuteNonQueryAsync(ct);
        await transaction.CommitAsync(ct);
    }

    // Keep an in-flight save from recreating a deleted account's row, including across host instances.
    private static async Task LockAccountAsync(NpgsqlConnection connection, long accountId, CancellationToken ct)
    {
        await using var command = new NpgsqlCommand("""
            SELECT pg_advisory_xact_lock(hashtext('beyondthemap'), hashint8($1))
            """, connection);
        command.Parameters.AddWithValue(accountId);
        await command.ExecuteNonQueryAsync(ct);
    }

    public ValueTask DisposeAsync() => database.DisposeAsync();
}
