"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Landmark, MapPin, Search, UtensilsCrossed } from "lucide-react";
import type { Temple } from "@/types/database";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

export interface TempleWithCount extends Temple {
  prasadamCount: number;
}

export function TempleDiscoveryGrid({ temples }: { temples: TempleWithCount[] }) {
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("ALL");

  const locations = useMemo(() => {
    const set = new Set(temples.map((t) => t.location));
    return Array.from(set).sort();
  }, [temples]);

  const filtered = useMemo(() => {
    return temples.filter((t) => {
      const matchesName =
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.location.toLowerCase().includes(search.toLowerCase());
      const matchesLocation = locationFilter === "ALL" || t.location === locationFilter;
      return matchesName && matchesLocation;
    });
  }, [temples, search, locationFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search temples by name..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="sm:w-64"
        >
          <option value="ALL">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card py-16 text-center">
          <Landmark className="mx-auto h-10 w-10 text-muted-foreground/60" />
          <p className="mt-3 text-base font-medium text-foreground">No temples found</p>
          <p className="text-sm text-muted-foreground">
            Try adjusting your search or location filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {filtered.map((temple) => (
            <Card key={temple.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div className="aspect-[16/10] w-full bg-muted overflow-hidden relative">
                  {temple.image_urls?.[0] ? (
                    <img
                      src={temple.image_urls[0]}
                      alt={temple.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-secondary text-primary/40">
                      <Landmark className="h-12 w-12" />
                    </div>
                  )}
                </div>
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-accent">
                    <MapPin className="h-3.5 w-3.5" />
                    {temple.location}
                  </div>
                  <h3 className="font-serif text-xl font-bold text-foreground line-clamp-1">
                    {temple.name}
                  </h3>
                </CardHeader>
                <CardContent className="pb-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-primary" />
                    {temple.prasadamCount} Prasadam {temple.prasadamCount === 1 ? "item" : "items"} available
                  </div>
                </CardContent>
              </div>
              <CardFooter className="pt-0">
                <Link
                  href={`/temples/${temple.id}`}
                  className={cn(buttonVariants(), "w-full")}
                >
                  View Temple
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
