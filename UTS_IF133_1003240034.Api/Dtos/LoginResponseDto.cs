namespace UTS_IF133_1003240034.Api.Dtos;

public sealed record LoginResponseDto(
    string TokenType,
    string AccessToken,
    DateTime ExpiresAtUtc);
