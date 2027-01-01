import { afterEach, describe, expect, jest, test } from "@jest/globals"

import {
  generateHtpasswdHash,
  generateTraefikDynamicConfig,
  generateTraefikStaticConfig,
} from "../src/compose/traefik-config"

describe("Traefik Config Generator", () => {
  const originalBun = (globalThis as Record<string, unknown>).Bun

  afterEach(() => {
    if (originalBun === undefined) {
      delete (globalThis as Record<string, unknown>).Bun
    } else {
      ;(globalThis as Record<string, unknown>).Bun = originalBun
    }
  })

  test("generateTraefikStaticConfig produces valid static config", () => {
    const config = generateTraefikStaticConfig()
    expect(config).toContain("api:")
    expect(config).toContain("entryPoints:")
    expect(config).toContain('address: ":80"')
    expect(config).toContain('directory: "/etc/traefik"')
  })

  test("generateTraefikDynamicConfig escapes $ in bcrypt hashes", () => {
    const fakeHash = "$2b$10$abcdefghijklmnopqrstuv1234567890123456789012345678901"
    const config = generateTraefikDynamicConfig([], {
      username: "admin",
      passwordHash: fakeHash,
    })

    expect(config).toContain("security-headers:")
    expect(config).toContain("basic-auth:")
    expect(config).toContain(
      '"admin:$$2b$$10$$abcdefghijklmnopqrstuv1234567890123456789012345678901"'
    )
  })

  test("generateHtpasswdHash delegates to Bun.password.hashSync with bcrypt cost 10", () => {
    const mockHash = "$2b$10$mockedbcrypthashvalue12345678901234567890123456789012"
    const hashSync = jest.fn<
      (password: string, options: { algorithm: string; cost: number }) => string
    >(() => mockHash)

    ;(globalThis as Record<string, unknown>).Bun = {
      password: { hashSync },
    }

    const result = generateHtpasswdHash("my-secret-password")

    expect(hashSync).toHaveBeenCalledWith("my-secret-password", {
      algorithm: "bcrypt",
      cost: 10,
    })
    expect(result).toBe(mockHash)
  })
})
