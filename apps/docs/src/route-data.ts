// Route middleware, where pagination stays inside a line. Starlight chains every sidebar group, which
// would walk a reader from the last page of one line into the first page of the next.
import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { archivedLineForPath, packageForPath } from './package-registry';

// The base of the line a docs path belongs to. The latest line answers with the package base.
function lineOf(path: string): string {
  const pkg = packageForPath(path);
  const line = pkg.lines === undefined ? null : archivedLineForPath(pkg.lines, path);
  return line === null ? pkg.base : line.base;
}

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;
  const here = lineOf(context.url.pathname);
  const { prev, next } = route.pagination;
  route.pagination = {
    prev: prev !== undefined && lineOf(prev.href) === here ? prev : undefined,
    next: next !== undefined && lineOf(next.href) === here ? next : undefined,
  };
});
