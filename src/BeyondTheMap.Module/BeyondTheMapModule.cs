using System.Reflection;
using MatGame.Sdk;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace BeyondTheMap.Module;

public sealed class BeyondTheMapModule : IGameModule
{
    public GameInfo Info { get; } = new("beyondthemap", "Beyond the Map",
        "Wechsle mit Jules zwischen zwei Welten, finde die drei Ringe und stelle dich dem Kartografen.",
        typeof(BeyondTheMapModule).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion,
        1, null, "#126968", "img/cover.png", "img/compass.svg");

    public IReadOnlyList<AdminLink> Admin { get; } = [new("Spielfortschritt", "/Admin/BeyondTheMap", "dashboard")];

    public void AddServices(IServiceCollection services, GameEnvironment environment) =>
        services.AddSingleton(sp => new SaveStore(environment.ConnectionString, sp.GetRequiredService<IGameAccounts>()));

    public void MapGame(IEndpointRouteBuilder game, GameEnvironment environment)
    {
        game.MapMethods("/", [HttpMethods.Get, HttpMethods.Head], (HttpContext http, IWebHostEnvironment host) =>
        {
            if (!http.Request.Path.Value!.EndsWith('/'))
                return Results.Redirect(http.Request.PathBase + environment.BasePath + "/" + http.Request.QueryString);

            var file = host.WebRootFileProvider.GetFileInfo("beyondthemap/index.html");
            if (!file.Exists) return Results.NotFound();
            http.Response.Headers.CacheControl = "no-cache";
            return Results.Stream(file.CreateReadStream(), "text/html; charset=utf-8");
        }).AllowAnonymous();

        var api = game.MapGroup("/api").ForGame(Info).RequireAuthorization(GameAccounts.AnyScheme);
        api.MapGet("/save", async (HttpContext http, SaveStore store, CancellationToken ct) =>
        {
            http.Response.Headers.CacheControl = "no-store";
            var accountId = http.User.ToAccount()!.Id;
            var save = await store.ReadAsync(accountId, ct);
            return Results.Ok(new { accountId, save.State, save.Rings, save.Won, save.Revision });
        });
        api.MapPut("/save", async (HttpContext http, SaveGame save, SaveStore store, CancellationToken ct) =>
        {
            http.Response.Headers.CacheControl = "no-store";
            if (!save.IsValid())
                return Results.BadRequest(new { error = "Der Spielstand ist ungültig oder zu groß." });

            var revision = await store.WriteAsync(http.User.ToAccount()!.Id, save, ct);
            return revision switch
            {
                null => Results.Unauthorized(),
                0 => Results.Conflict(new { error = "Auf dem Server liegt ein anderer Spielstand. Bitte lade das Spiel neu." }),
                _ => Results.Ok(new { revision })
            };
        }).WithMetadata(new RequestSizeLimitAttribute(SaveGame.MaxStateBytes + 1024));
    }

    public Task StartAsync(IServiceProvider services, CancellationToken ct) =>
        services.GetRequiredService<SaveStore>().InitializeAsync(ct);

    // The local single-player adventure has no server rooms.
    public Task<GameStats> StatsAsync(IServiceProvider services, CancellationToken ct) =>
        Task.FromResult(new GameStats(0, 0));

    public Task<GameProfile?> ProfileAsync(IServiceProvider services, long accountId, CancellationToken ct) =>
        services.GetRequiredService<SaveStore>().ProfileAsync(accountId, ct);

    public Task AccountDeletedAsync(IServiceProvider services, long accountId, CancellationToken ct) =>
        services.GetRequiredService<SaveStore>().DeleteAsync(accountId, ct);
}
