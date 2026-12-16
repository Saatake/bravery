using LolArena.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LolArena.Api.Repositories;

// Contexto do Entity Framework Core configurado para PostgreSQL (Neon ou Supabase)
public sealed class ArenaDbContext : DbContext
{
    public ArenaDbContext(DbContextOptions<ArenaDbContext> options) : base(options)
    {
    }

    public DbSet<MatchRecord> Matches => Set<MatchRecord>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<MatchRecord>(entity =>
        {
            entity.ToTable("arena_matches");
            entity.HasKey(m => m.Id);

            entity.Property(m => m.Id).HasColumnName("id");

            entity.Property(m => m.CreatedAt)
                .HasColumnName("created_at")
                .IsRequired();

            entity.Property(m => m.Outcome)
                .HasColumnName("outcome")
                .HasConversion<string>()
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(m => m.Note)
                .HasColumnName("note")
                .HasMaxLength(120);

            entity.Property(m => m.PicksJson)
                .HasColumnName("picks")
                .HasColumnType("jsonb")
                .IsRequired();

            entity.HasIndex(m => m.CreatedAt).IsDescending();
        });
    }
}
