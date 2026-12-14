using System.ComponentModel.DataAnnotations;

namespace UTS_IF133_1003240034.Api.Dtos;

public sealed class LoginRequestDto
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}
