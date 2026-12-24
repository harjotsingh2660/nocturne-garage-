import type { Build } from '../data/builds'

export function buildLinkId(build: Build) {
  return build.serial.replace(/^#/, '')
}

export function buildUrl(build: Build) {
  const url = new URL(window.location.href)
  url.searchParams.set('build', buildLinkId(build))
  return url.toString()
}

export function findBuildByLinkId(builds: Build[], linkId: string) {
  return builds.find((build) => buildLinkId(build).toLowerCase() === linkId.toLowerCase())
}
