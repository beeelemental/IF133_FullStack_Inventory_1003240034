using UTS_IF133_1003240034.Api.Data;
using UTS_IF133_1003240034.Api.Dtos;
using UTS_IF133_1003240034.Api.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace UTS_IF133_1003240034.Api.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILogger<ProductsController> _logger;

    public ProductsController(
        AppDbContext context,
        ILogger<ProductsController> logger)
    {
        _context = context;
        _logger = logger;
    }

    // GET: api/Products
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductReadDto>>> GetProducts()
    {
        var products = await _context.Products
            .Select(p => new ProductReadDto
            {
                Id = p.Id,
                Code = p.Code,
                Name = p.Name,
                Price = p.Price,
                Stock = p.Stock,
                IsActive = p.IsActive
            })
            .ToListAsync();

        return Ok(products);
    }

    // GET: api/Products/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductReadDto>> GetProduct(int id)
    {
        var product = await _context.Products.FindAsync(id);

        if (product is null)
        {
            _logger.LogWarning("Product {Id} not found", id);

            return NotFound(new ProblemDetails
            {
                Title = "Product not found",
                Detail = $"Product with id {id} was not found.",
                Status = StatusCodes.Status404NotFound
            });
        }

        return Ok(ToReadDto(product));
    }

    // POST: api/Products
    [HttpPost]
    public async Task<ActionResult<ProductReadDto>> CreateProduct(
        CreateProductDto dto)
    {
        var trimmedCode = dto.Code.Trim();

        var codeExists = await _context.Products
            .AnyAsync(p => p.Code == trimmedCode);

        if (codeExists)
        {
            _logger.LogWarning(
                "Product creation failed. Code {Code} is already in use",
                trimmedCode);

            return Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Kode produk sudah digunakan",
                Detail = $"Kode produk '{trimmedCode}' sudah tersedia pada Product lain."
            });
        }

        var product = new Product
        {
            Code = trimmedCode,
            Name = dto.Name.Trim(),
            Price = dto.Price,
            Stock = dto.Stock,
            IsActive = dto.IsActive
        };

        _context.Products.Add(product);
        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Created product {Id} - {Name}",
            product.Id,
            product.Name);

        return CreatedAtAction(
            nameof(GetProduct),
            new { id = product.Id },
            ToReadDto(product));
    }

    // PUT: api/Products/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateProduct(
        int id,
        UpdateProductDto dto)
    {
        var product = await _context.Products.FindAsync(id);

        if (product is null)
        {
            _logger.LogWarning(
                "Update failed. Product {Id} not found",
                id);

            return NotFound(new ProblemDetails
            {
                Title = "Product not found",
                Detail = $"Product with id {id} was not found.",
                Status = StatusCodes.Status404NotFound
            });
        }

        var trimmedCode = dto.Code.Trim();

        var codeExists = await _context.Products
            .AnyAsync(p => p.Code == trimmedCode && p.Id != id);

        if (codeExists)
        {
            _logger.LogWarning(
                "Product update failed. Code {Code} is already in use",
                trimmedCode);

            return Conflict(new ProblemDetails
            {
                Status = StatusCodes.Status409Conflict,
                Title = "Kode produk sudah digunakan",
                Detail = $"Kode produk '{trimmedCode}' sudah tersedia pada Product lain."
            });
        }

        product.Code = trimmedCode;
        product.Name = dto.Name.Trim();
        product.Price = dto.Price;
        product.Stock = dto.Stock;
        product.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Updated product {Id}",
            id);

        return NoContent();
    }

    // DELETE: api/Products/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var product = await _context.Products.FindAsync(id);

        if (product is null)
        {
            _logger.LogWarning(
                "Delete failed. Product {Id} not found",
                id);

            return NotFound(new ProblemDetails
            {
                Title = "Product not found",
                Detail = $"Product with id {id} was not found.",
                Status = StatusCodes.Status404NotFound
            });
        }

        _context.Products.Remove(product);
        await _context.SaveChangesAsync();

        _logger.LogInformation(
            "Deleted product {Id}",
            id);

        return NoContent();
    }

    private static ProductReadDto ToReadDto(Product product)
    {
        return new ProductReadDto
        {
            Id = product.Id,
            Code = product.Code,
            Name = product.Name,
            Price = product.Price,
            Stock = product.Stock,
            IsActive = product.IsActive
        };
    }
}