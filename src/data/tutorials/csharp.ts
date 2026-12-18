import type { Tutorial } from '../../types';

export const CSHARP: Record<string, Tutorial> = {
  'csharp/cs-basics': {
    goal: 'Write modern C#: records, null safety, LINQ and async.',
    steps: [
      {
        title: 'The dotnet tool and types',
        body: `\`dotnet new\` creates a project, \`dotnet run\` starts it, and \`dotnet test\` runs the tests.

\`var\` infers the type at compile time: \`var x = 5;\` is an \`int\` and stays one. A \`struct\` is a value type, so assigning it makes a copy. A \`class\` is a reference type.

A record is a short way to write a data type. Two records with the same values are equal (value-based equality).`,
        code: {
          lang: 'csharp',
          src: `// dotnet new console -o Quest && cd Quest && dotnet run
var x = 5;
Console.WriteLine($"Hello {x}");          // interpolated string

record Person(string Name, int Age);

var a = new Person("Ada", 36);
var b = new Person("Ada", 36);
Console.WriteLine(a == b);                // True
var older = a with { Age = 37 };          // a changed copy`,
        },
      },
      {
        title: 'Living without null errors',
        body: `With nullable reference types on, which is the default in new projects, \`string\` should never be null and \`string?\` may be. The compiler warns you when you use something that could be null.

- \`user?.Name\` gives null if \`user\` is null, instead of throwing.
- \`name ?? "unknown"\` gives the right side if the left is null.`,
        code: {
          lang: 'csharp',
          src: `string? name = FindName(42);

int length = name?.Length ?? 0;
string shown = name ?? "unknown";

if (name is not null)
    Console.WriteLine(name.ToUpper());    // the compiler knows it is safe here`,
        },
      },
      {
        title: 'Pattern matching',
        body: '`is` tests a type and can declare a variable in the same step. A switch expression returns a value, and `_` matches anything else.',
        code: {
          lang: 'csharp',
          src: `if (obj is string s)
    Console.WriteLine(s.Length);

string label = x switch
{
    0 => "none",
    1 => "one",
    > 100 => "many",
    _ => "some",
};`,
        },
      },
      {
        title: 'LINQ',
        body: `LINQ queries collections and other data sources. It works on everything that implements \`IEnumerable<T>\`, the interface that lists and arrays share.

Queries are lazy. \`list.Where(...)\` does nothing until you go through the result, with \`foreach\` or \`ToList()\`.

\`First()\` throws when there is nothing, while \`FirstOrDefault()\` returns the default value, which is null for classes.`,
        code: {
          lang: 'csharp',
          src: `var names = users
    .Where(u => u.Active)
    .OrderBy(u => u.Name)
    .Select(u => u.Name)
    .ToList();                    // runs here

var admin = users.FirstOrDefault(u => u.Role == "admin");
var perCity = users.GroupBy(u => u.City).Select(g => new { City = g.Key, Count = g.Count() });`,
        },
        tryIt: 'From a list of orders, get the total per customer, highest first.',
      },
      {
        title: 'async and await',
        body: `A method that uses \`await\` is marked \`async\` and usually returns \`Task\` or \`Task<T>\`. While it waits, the thread is free for other work.

Avoid \`async void\`, except for event handlers: the caller cannot await it, and its exceptions are hard to catch.`,
        code: {
          lang: 'csharp',
          src: `async Task<string> LoadAsync(string url)
{
    using var client = new HttpClient();
    return await client.GetStringAsync(url);
}

string html = await LoadAsync("https://example.com");
string[] both = await Task.WhenAll(LoadAsync(urlA), LoadAsync(urlB));   // at the same time`,
        },
      },
      {
        title: 'Cleaning up and testing',
        body: `\`using var\` calls \`Dispose\` at the end of the enclosing scope, even after an exception. Use it for files, streams and connections.

Tests usually use xUnit, where \`[Fact]\` marks one.`,
        code: {
          lang: 'csharp',
          src: `using var stream = File.OpenRead("data.txt");
using var reader = new StreamReader(stream);
Console.WriteLine(reader.ReadLine());

public class MathTests
{
    [Fact]
    public void Adds() => Assert.Equal(5, Calculator.Add(2, 3));
}`,
        },
      },
    ],
    mistakes: [
      'Writing `async void` in ordinary code.',
      'Running the same lazy query several times without `ToList()`.',
      'Silencing null warnings with `!` instead of handling null.',
    ],
    recap: [
      'Records compare by value; structs are copied.',
      '`string?`, `?.` and `??` deal with null.',
      'LINQ queries run when you enumerate them.',
      'Async methods return `Task` or `Task<T>`.',
    ],
  },
  'csharp/aspnet': {
    goal: 'Build a web API with ASP.NET Core: endpoints, services, middleware and settings.',
    steps: [
      {
        title: 'A minimal API',
        body: `ASP.NET Core runs on Windows, Linux and macOS. Its web server is called Kestrel. In a minimal API, \`app.MapGet\` connects a path to a function. Parameters are filled by name: \`{id}\` in the route goes to \`int id\`.

\`Results\` holds helpers for the answer, such as \`Results.NotFound()\` for a 404. \`MapGroup\` gives several endpoints one prefix and shared settings.`,
        code: {
          lang: 'csharp',
          caption: 'Program.cs',
          src: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var todos = app.MapGroup("/api/todos");
todos.MapGet("/", (TodoService service) => service.All());
todos.MapGet("/{id}", (int id, TodoService service) =>
    service.Find(id) is { } todo ? Results.Ok(todo) : Results.NotFound());
todos.MapPost("/", (Todo todo, TodoService service) =>
    Results.Created($"/api/todos/{service.Add(todo).Id}", todo));

app.Run();`,
        },
      },
      {
        title: 'Services and lifetimes',
        body: `Dependency injection is built in. Register a service, and ASP.NET Core passes it where it is needed. Choose how long an instance lives:

- \`AddTransient\`: a new one every time it is requested.
- \`AddScoped\`: one per HTTP request. \`AddDbContext\` uses this.
- \`AddSingleton\`: one for the whole app.

A singleton must not depend on a scoped service. It would keep that one instance forever, which is called a captive dependency.

Ask for \`ILogger<T>\` in the constructor to get a logger.`,
        code: {
          lang: 'csharp',
          src: `builder.Services.AddScoped<TodoService>();
builder.Services.AddSingleton<IClock, SystemClock>();
builder.Services.AddDbContext<AppDb>(o => o.UseNpgsql(connectionString));

public class TodoService(AppDb db, ILogger<TodoService> logger)
{
    public List<Todo> All()
    {
        logger.LogInformation("Listing todos");
        return db.Todos.ToList();
    }
}`,
        },
      },
      {
        title: 'The middleware pipeline',
        body: `Every request passes through the middleware in the order you added it, so order matters.

- The exception handler goes early, so it catches errors from everything after it.
- Authentication (who are you?) comes before authorization (may you?).
- A frontend on another origin needs \`AddCors\` and \`UseCors\` with a policy.`,
        code: {
          lang: 'csharp',
          src: `builder.Services.AddCors(o => o.AddPolicy("web", p =>
    p.WithOrigins("https://myapp.com").AllowAnyHeader().AllowAnyMethod()));

app.UseExceptionHandler("/error");
app.UseCors("web");
app.UseAuthentication();
app.UseAuthorization();`,
        },
      },
      {
        title: 'Settings and secrets',
        body: `\`appsettings.json\` holds the defaults. The variable \`ASPNETCORE_ENVIRONMENT\` names the environment, and a file such as \`appsettings.Development.json\` overrides the base.

Never commit secrets. On your machine, keep them in user secrets. In production, use environment variables or a vault.`,
        code: {
          lang: 'shell',
          src: `dotnet user-secrets init
dotnet user-secrets set "Stripe:Key" "sk_test_123"

# read it in code:  builder.Configuration["Stripe:Key"]
# in production:    Stripe__Key=sk_live_... (two underscores for the colon)`,
        },
      },
      {
        title: 'Controllers and validation',
        body: `Larger APIs often use controllers. \`[ApiController]\` adds automatic 400 answers for invalid input, and works out where each parameter comes from.

Rules are attributes on the model, such as \`[Required]\` and \`[Range]\`.`,
        code: {
          lang: 'csharp',
          src: `public class NewProduct
{
    [Required] public string Name { get; set; } = "";
    [Range(0.01, 10000)] public decimal Price { get; set; }
}

[ApiController]
[Route("api/[controller]")]
public class ProductsController(ProductService service) : ControllerBase
{
    [HttpPost]
    public ActionResult<Product> Create(NewProduct input)      // 400 if invalid
        => CreatedAtAction(nameof(Get), new { id = 1 }, service.Create(input));

    [HttpGet("{id}")]
    public ActionResult<Product> Get(int id) => service.Find(id) is { } p ? p : NotFound();
}`,
        },
        tryIt: 'Post a product without a name and read the 400 answer.',
      },
      {
        title: 'Documentation',
        body: 'Since .NET 9, `AddOpenApi()` creates an OpenAPI document for your endpoints. You can import it into tools, or add a page such as Scalar or Swagger UI to try the API in the browser.',
        code: {
          lang: 'csharp',
          src: `builder.Services.AddOpenApi();
var app = builder.Build();
if (app.Environment.IsDevelopment())
    app.MapOpenApi();          // /openapi/v1.json`,
        },
      },
    ],
    mistakes: [
      'Calling `UseAuthorization` before `UseAuthentication`.',
      'Injecting a scoped service into a singleton.',
      'Putting API keys in `appsettings.json`.',
    ],
    recap: [
      '`MapGet` and friends define endpoints; `MapGroup` shares a prefix.',
      'Transient, scoped and singleton set how long a service lives.',
      'Middleware runs in order: exceptions first, then authentication, then authorization.',
      'Settings come from files per environment; secrets come from user secrets or variables.',
    ],
  },
  'csharp/efcore': {
    goal: 'Use a database from C#, protect your API, test it in memory, and build a UI with Blazor.',
    steps: [
      {
        title: 'DbContext and entities',
        body: 'A `DbContext` is a session with the database. A `DbSet<Product>` represents the `Product` table. By convention, a property named `Id` or `ProductId` is the primary key. Finer details go in `OnModelCreating` with the Fluent API.',
        code: {
          lang: 'csharp',
          src: `public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public List<Comment> Comments { get; set; } = [];
}

public class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();

    protected override void OnModelCreating(ModelBuilder model) =>
        model.Entity<Product>().Property(p => p.Price).HasPrecision(10, 2);
}`,
        },
      },
      {
        title: 'Migrations',
        body: 'After changing your classes, create a migration and apply it. `remove` takes back the last migration, as long as it has not been applied.',
        code: {
          lang: 'shell',
          src: `dotnet tool install --global dotnet-ef
dotnet ef migrations add AddProducts
dotnet ef database update
dotnet ef migrations remove`,
        },
      },
      {
        title: 'Queries and changes',
        body: `EF Core turns LINQ into SQL, and sends it only when the query runs, for example at \`ToListAsync()\`. \`Include\` loads related data together with it.

EF Core tracks what it loads, so it can save changes. For read-only queries, \`AsNoTracking()\` skips that work.

\`Add\` writes nothing yet. \`SaveChangesAsync()\` sends all changes in one transaction.`,
        code: {
          lang: 'csharp',
          src: `var cheap = await db.Products
    .AsNoTracking()
    .Where(p => p.Price < 10)
    .Include(p => p.Comments)
    .ToListAsync();

db.Products.Add(new Product { Name = "Potion", Price = 5 });
await db.SaveChangesAsync();        // the INSERT happens here`,
        },
        tryIt: 'Log the SQL with `options.LogTo(Console.WriteLine)`, and compare a query with and without `Include`.',
      },
      {
        title: 'Login and tokens',
        body: `ASP.NET Core Identity manages users and stores passwords as salted hashes. For APIs, clients often send a JWT in the header \`Authorization: Bearer <token>\`.

\`[Authorize]\` on an endpoint requires a signed-in user.`,
        code: {
          lang: 'csharp',
          src: `builder.Services.AddAuthentication().AddJwtBearer(o =>
{
    o.Authority = "https://login.example.com";
    o.Audience = "quest-api";
});
builder.Services.AddAuthorization();

app.MapGet("/me", [Authorize] (ClaimsPrincipal user) => user.Identity?.Name);
app.MapDelete("/users/{id}", DeleteUser).RequireAuthorization(p => p.RequireRole("admin"));`,
        },
      },
      {
        title: 'Testing',
        body: `In xUnit, \`[Fact]\` is one test. \`[Theory]\` with \`[InlineData]\` runs the same test with several inputs.

\`WebApplicationFactory\` starts your whole app in memory and gives you an \`HttpClient\` for it: an integration test without a server.

Do not test data access with the EF Core in-memory provider. It is not a relational database, and ignores constraints and SQL details. Use the real database in a container.`,
        code: {
          lang: 'csharp',
          src: `public class ProductTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Theory]
    [InlineData("/api/products", HttpStatusCode.OK)]
    [InlineData("/api/products/999", HttpStatusCode.NotFound)]
    public async Task ReturnsStatus(string url, HttpStatusCode expected)
    {
        var res = await factory.CreateClient().GetAsync(url);
        Assert.Equal(expected, res.StatusCode);
    }
}`,
        },
      },
      {
        title: 'Blazor',
        body: `Blazor builds interactive web pages in C# instead of JavaScript. Components are \`.razor\` files that mix HTML and C#.

With Blazor WebAssembly, your C# runs in the browser itself. With Blazor Server, it runs on the server, which sends updates over a connection.`,
        code: {
          lang: 'razor',
          caption: 'Counter.razor',
          src: `<h1>Count: @count</h1>
<button @onclick="Increment">Add</button>

@code {
    private int count = 0;
    private void Increment() => count++;
}`,
        },
      },
    ],
    mistakes: [
      'Forgetting `SaveChangesAsync()`.',
      'Testing queries against the in-memory provider.',
      'Loading related data in a loop instead of with `Include`.',
    ],
    recap: [
      'A `DbContext` is a session; `DbSet` is a table.',
      '`migrations add`, then `database update`.',
      'Queries run at `ToListAsync()`; changes are written at `SaveChanges`.',
      '`WebApplicationFactory` tests the whole app in memory.',
    ],
  },
};
