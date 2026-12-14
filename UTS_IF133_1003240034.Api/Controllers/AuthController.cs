using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using UTS_IF133_1003240034.Api.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace UTS_IF133_1003240034.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
public sealed class AuthController : ControllerBase
{
    private static readonly object PasswordHasherUser = new();
    private static readonly TimeSpan TokenLifetime = TimeSpan.FromMinutes(60);

    private readonly IConfiguration _configuration;
    private readonly PasswordHasher<object> _passwordHasher;

    public AuthController(
        IConfiguration configuration,
        PasswordHasher<object> passwordHasher)
    {
        _configuration = configuration;
        _passwordHasher = passwordHasher;
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public ActionResult<LoginResponseDto> Login(LoginRequestDto request)
    {
        var configuredUsername = _configuration["DemoUser:Username"]!;
        var configuredPasswordHash = _configuration["DemoUser:PasswordHash"]!;
        var usernameMatches = string.Equals(
            request.Username,
            configuredUsername,
            StringComparison.Ordinal);
        var passwordVerification = _passwordHasher.VerifyHashedPassword(
            PasswordHasherUser,
            configuredPasswordHash,
            request.Password);

        if (!usernameMatches ||
            passwordVerification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new ProblemDetails
            {
                Status = StatusCodes.Status401Unauthorized,
                Title = "Invalid credentials",
                Detail = "The username or password is incorrect."
            });
        }

        var issuer = _configuration["Jwt:Issuer"]!;
        var audience = _configuration["Jwt:Audience"]!;
        var signingKey = Convert.FromBase64String(_configuration["Jwt:Key"]!);
        var issuedAtUtc = DateTime.UtcNow;
        var expiresAtUtc = issuedAtUtc.Add(TokenLifetime);
        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(signingKey),
            SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, configuredUsername),
            new Claim(ClaimTypes.NameIdentifier, configuredUsername),
            new Claim(ClaimTypes.Name, configuredUsername),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
        };
        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            issuedAtUtc,
            expiresAtUtc,
            credentials);

        return Ok(new LoginResponseDto(
            "Bearer",
            new JwtSecurityTokenHandler().WriteToken(token),
            expiresAtUtc));
    }
}
