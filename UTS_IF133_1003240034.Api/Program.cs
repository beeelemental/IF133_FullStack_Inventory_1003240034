using UTS_IF133_1003240034.Api.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

RequireConfiguration(builder.Configuration, "DemoUser:Username");
var passwordHash = RequireConfiguration(builder.Configuration, "DemoUser:PasswordHash");
var jwtIssuer = RequireConfiguration(builder.Configuration, "Jwt:Issuer");
var jwtAudience = RequireConfiguration(builder.Configuration, "Jwt:Audience");
var encodedSigningKey = RequireConfiguration(builder.Configuration, "Jwt:Key");

byte[] signingKeyBytes;
try
{
    signingKeyBytes = Convert.FromBase64String(encodedSigningKey);
}
catch (FormatException exception)
{
    throw new InvalidOperationException("Jwt:Key must be a Base64-encoded signing key.", exception);
}

if (signingKeyBytes.Length < 32)
{
    throw new InvalidOperationException("Jwt:Key must contain at least 32 random bytes.");
}

if (!IsIdentityV3PasswordHash(passwordHash))
{
    throw new InvalidOperationException("DemoUser:PasswordHash must be an Identity V3 password hash.");
}

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddSingleton(new PasswordHasher<object>());
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(signingKeyBytes),
            ClockSkew = TimeSpan.FromSeconds(30),
            RequireExpirationTime = true,
            RequireSignedTokens = true,
            ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
        };
    });
builder.Services.AddAuthorization();

// Entity Framework Core + SQLite
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("DefaultConnection")));

// Built-in OpenAPI
builder.Services.AddOpenApi();

var app = builder.Build();

// Global error handling
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exceptionHandler =
            context.Features.Get<IExceptionHandlerFeature>();

        var logger = context.RequestServices
            .GetRequiredService<ILogger<Program>>();

        if (exceptionHandler?.Error is not null)
        {
            logger.LogError(
                exceptionHandler.Error,
                "Unexpected error occurred while processing {Path}",
                context.Request.Path);
        }

        context.Response.StatusCode =
            StatusCodes.Status500InternalServerError;

        await context.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "Internal server error",
                Detail = "An unexpected error occurred while processing the request."
            });
    });
});

// Swagger/OpenAPI hanya untuk Development
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();

    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint(
            "/openapi/v1.json",
            "UTS IF133 API v1");
    });
}

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();

static string RequireConfiguration(IConfiguration configuration, string key)
{
    var value = configuration[key];
    return !string.IsNullOrWhiteSpace(value)
        ? value
        : throw new InvalidOperationException($"Required configuration '{key}' is missing.");
}

static bool IsIdentityV3PasswordHash(string encodedHash)
{
    try
    {
        var hashBytes = Convert.FromBase64String(encodedHash);
        return hashBytes.Length >= 61 && hashBytes[0] == 0x01;
    }
    catch (FormatException)
    {
        return false;
    }
}

public partial class Program
{
}
