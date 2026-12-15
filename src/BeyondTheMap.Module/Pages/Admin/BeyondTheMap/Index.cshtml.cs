using MatGame.Sdk;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.Extensions.DependencyInjection;

namespace BeyondTheMap.Module.Pages;

[Authorize(Policy = GameAccounts.AdminPolicy)]
public sealed class AdventureModel : PageModel
{
    public IReadOnlyList<long> Counts { get; private set; } = [];

    public async Task<IActionResult> OnGetAsync(CancellationToken ct)
    {
        var store = HttpContext.RequestServices.GetService<SaveStore>();
        if (store is null) return NotFound();
        Counts = await store.OverviewAsync(ct);
        return Page();
    }
}
