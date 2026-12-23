import React from 'react';
import Link from 'next/link';

/** Server-rendered links to the city pages, collapsed so they do not crowd the map. */
export function CityLinks({ cities }: { cities: string[] }) {
  return (
    <details>
      <summary className="min-h-6 cursor-pointer rounded px-1 text-[11px] leading-6 underline underline-offset-2 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500">
        Jobs by city
      </summary>
      <ul className="absolute bottom-full left-1/2 z-[1000] mb-1 grid w-64 -translate-x-1/2 grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-white p-3 text-xs shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        {cities.map((city) => (
          <li key={city}>
            <Link href={`/jobs/${city}`} prefetch={false} className="block rounded px-1 py-1 capitalize hover:text-blue-600">
              {city.replace(/-/g, ' ')}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
