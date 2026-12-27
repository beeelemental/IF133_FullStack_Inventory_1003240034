using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using UTS_IF133_1003240034.Api.Data;
using UTS_IF133_1003240034.Api.Dtos;
using UTS_IF133_1003240034.Api.Entities;
using Microsoft.AspNetCore.Identity;
using Xunit;

namespace UTS_IF133_1003240034.Api.Tests;

public sealed class AuthenticationTests : IClassFixture<AuthenticationApiFactory>
{
    private readonly AuthenticationApiFactory _factory;

    public AuthenticationTests(AuthenticationApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task LoginWithInvalidCredentialsReturnsUnauthorized()
    {
        using var client = CreateClient();
        using var response = await client.PostAsJsonAsync(
            "/api/Auth/login",
            new LoginRequestDto
            {
                Username = _factory.Username,
                Password = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ProductsWithoutTokenReturnsUnauthorized()
    {
        using var client = CreateClient();
        using var response = await client.GetAsync("/api/Products");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ProductsWithInvalidTokenReturnsUnauthorized()
    {
        using var client = CreateClient();
        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", "invalid-test-token");

        using var response = await client.GetAsync("/api/Products");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ValidLoginReturnsTokenThatCanAccessProducts()
    {
        using var client = CreateClient();
        using var loginResponse = await client.PostAsJsonAsync(
            "/api/Auth/login",
            new LoginRequestDto
            {
                Username = _factory.Username,
                Password = _factory.Password
            });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        var login = await loginResponse.Content.ReadFromJsonAsync<LoginResponseDto>();
        Assert.NotNull(login);
        Assert.Equal("Bearer", login.TokenType);
        Assert.True(login.ExpiresAtUtc > DateTime.UtcNow);
        Assert.False(string.IsNullOrWhiteSpace(login.AccessToken));

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue(login.TokenType, login.AccessToken);

        using var productsResponse = await client.GetAsync("/api/Products");

        Assert.Equal(HttpStatusCode.OK, productsResponse.StatusCode);
    }

    [Fact]
    public async Task AuthenticatedGetForNonexistentProductReturnsNotFound()
    {
        using var client = CreateClient();
        using var loginResponse = await client.PostAsJsonAsync(
            "/api/Auth/login",
            new LoginRequestDto
            {
                Username = _factory.Username,
                Password = _factory.Password
            });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        var login = await loginResponse.Content.ReadFromJsonAsync<LoginResponseDto>();
        Assert.NotNull(login);

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue(login.TokenType, login.AccessToken);

        using var response = await client.GetAsync(
            $"/api/Products/{int.MaxValue}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UnauthenticatedGetForNonexistentProductReturnsUnauthorized()
    {
        using var client = CreateClient();

        using var response = await client.GetAsync(
            $"/api/Products/{int.MaxValue}");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("", "1", "0")]
    [InlineData("Valid product", "-1", "0")]
    [InlineData("Valid product", "1", "-1")]
    public async Task InvalidProductInputReturnsBadRequestAndDoesNotPersist(
        string name,
        string price,
        string stock)
    {
        using var client = CreateClient();
        await AuthenticateAsync(client);
        var countBefore = await CountProductsAsync();

        using var response = await client.PostAsJsonAsync(
            "/api/Products",
            new CreateProductDto
            {
                Code = $"INV-{Guid.NewGuid():N}"[..20],
                Name = name,
                Price = decimal.Parse(price),
                Stock = int.Parse(stock)
            });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(countBefore, await CountProductsAsync());
    }

    [Fact]
    public async Task DuplicateProductCodeReturnsConflictAndDoesNotPersist()
    {
        using var client = CreateClient();
        var code = $"DUP-{Guid.NewGuid():N}"[..20];
        await SeedProductAsync(code);
        var countBefore = await CountProductsAsync();
        await AuthenticateAsync(client);

        using var response = await client.PostAsJsonAsync(
            "/api/Products",
            new CreateProductDto
            {
                Code = code,
                Name = "Duplicate product",
                Price = 1,
                Stock = 0
            });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(countBefore, await CountProductsAsync());
    }

    private HttpClient CreateClient()
    {
        _factory.EnsureDatabaseCreatedAsync().GetAwaiter().GetResult();
        return _factory.CreateClient();
    }

    private async Task AuthenticateAsync(HttpClient client)
    {
        using var loginResponse = await client.PostAsJsonAsync(
            "/api/Auth/login",
            new LoginRequestDto
            {
                Username = _factory.Username,
                Password = _factory.Password
            });

        Assert.Equal(HttpStatusCode.OK, loginResponse.StatusCode);
        var login = await loginResponse.Content.ReadFromJsonAsync<LoginResponseDto>();
        Assert.NotNull(login);

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue(login.TokenType, login.AccessToken);
    }

    private async Task<int> CountProductsAsync()
    {
        using var scope = _factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await dbContext.Products.CountAsync();
    }

    private async Task SeedProductAsync(string code)
    {
        using var scope = _factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        dbContext.Products.Add(new Product
        {
            Code = code,
            Name = "Existing product",
            Price = 1,
            Stock = 0,
            IsActive = true
        });
        await dbContext.SaveChangesAsync();
    }
}

public sealed class AuthenticationApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("Data Source=:memory:");
    private readonly SemaphoreSlim _databaseInitializationLock = new(1, 1);
    private readonly Dictionary<string, string?> _originalEnvironmentValues = new();
    private bool _databaseInitialized;

    public AuthenticationApiFactory()
    {
        _connection.Open();
        Username = $"test-{Guid.NewGuid():N}";
        Password = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        var passwordHash = new PasswordHasher<object>().HashPassword(new object(), Password);

        SetTestEnvironmentValue("DemoUser__Username", Username);
        SetTestEnvironmentValue("DemoUser__PasswordHash", passwordHash);
        SetTestEnvironmentValue("Jwt__Issuer", "InventoryManagement.Tests");
        SetTestEnvironmentValue("Jwt__Audience", "InventoryManagement.Tests");
        SetTestEnvironmentValue(
            "Jwt__Key",
            Convert.ToBase64String(RandomNumberGenerator.GetBytes(64)));
    }

    public string Username { get; }
    public string Password { get; }

    public async Task EnsureDatabaseCreatedAsync()
    {
        await _databaseInitializationLock.WaitAsync();
        try
        {
            if (_databaseInitialized)
            {
                return;
            }

            using var scope = Services.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            await dbContext.Database.EnsureCreatedAsync();
            _databaseInitialized = true;
        }
        finally
        {
            _databaseInitializationLock.Release();
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<AppDbContext>();
            services.AddDbContext<AppDbContext>(options => options.UseSqlite(_connection));
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);

        if (disposing)
        {
            _connection.Dispose();
            _databaseInitializationLock.Dispose();

            foreach (var (key, value) in _originalEnvironmentValues)
            {
                Environment.SetEnvironmentVariable(key, value);
            }
        }
    }

    private void SetTestEnvironmentValue(string key, string value)
    {
        _originalEnvironmentValues[key] = Environment.GetEnvironmentVariable(key);
        Environment.SetEnvironmentVariable(key, value);
    }
}
