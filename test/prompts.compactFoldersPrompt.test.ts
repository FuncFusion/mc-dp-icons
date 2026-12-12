/// <reference types="bun-types" />
import { mock, describe, test, expect, beforeAll, beforeEach } from "bun:test"
import { mockVscodeState, createMockVscode, resetMockState } from "./helpers"

mock.module("vscode", createMockVscode)

let showCompactFoldersPrompt: () => Promise<void>
let setExtensionContext: (context: unknown) => void

const DISMISSED_KEY = "mc-dp-icons.compactFoldersPromptDismissed"

beforeAll(async () => {
  const mod = await import("../src/prompts/compactFoldersPrompt")
  const dismissals = await import("../src/prompts/dismissals")
  showCompactFoldersPrompt = mod.showCompactFoldersPrompt
  setExtensionContext = dismissals.setExtensionContext
})

beforeEach(() => {
  resetMockState()
  setExtensionContext({
    globalState: {
      get: (key: string, defaultVal: unknown) =>
        key in mockVscodeState.globalState
          ? mockVscodeState.globalState[key]
          : defaultVal,
      update: async (key: string, val: unknown) => { mockVscodeState.globalState[key] = val },
      keys: () => Object.keys(mockVscodeState.globalState),
    },
  })
})

function setupMcWorkspace(compactFoldersValue: boolean) {
  mockVscodeState.configStore["compactFolders"] = compactFoldersValue
  mockVscodeState.findFilesResult = (include: string) => {
    if (include.includes("pack.mcmeta")) {
      return [{ fsPath: "/dp/pack.mcmeta", path: "/dp/pack.mcmeta", scheme: "file" }]
    }
    return []
  }
  mockVscodeState.tagContents["/dp/pack.mcmeta"] = JSON.stringify({ pack: { pack_format: 15 } })
  mockVscodeState.existingPaths.add("/dp")
  mockVscodeState.existingPaths.add("/dp/pack.mcmeta")
}

describe("showCompactFoldersPrompt", () => {
  test("skips when already dismissed", async () => {
    mockVscodeState.globalState[DISMISSED_KEY] = true
    await showCompactFoldersPrompt()
    expect(mockVscodeState.showInformationMessage).toBeUndefined()
  })

  test("skips when not MC workspace", async () => {
    await showCompactFoldersPrompt()
    expect(mockVscodeState.showInformationMessage).toBeUndefined()
  })

  test("skips when compactFolders already disabled", async () => {
    setupMcWorkspace(false)
    await showCompactFoldersPrompt()
    expect(mockVscodeState.showInformationMessage).toBeUndefined()
  })

  test("shows prompt for MC workspace with compact folders", async () => {
    setupMcWorkspace(true)
    await showCompactFoldersPrompt()
    expect(mockVscodeState.showInformationMessage).toContain("Compact Folders")
  })

  test("'Disable globally' click sets compactFolders global", async () => {
    setupMcWorkspace(true)
    mockVscodeState.showInformationMessageReturn = "Disable globally"
    await showCompactFoldersPrompt()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.configStore["compactFolders"]).toBe(false)
  })

  test("'Don\\'t show again' click persists the dismissal in globalState", async () => {
    setupMcWorkspace(true)
    mockVscodeState.showInformationMessageReturn = "Don't show again"
    await showCompactFoldersPrompt()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.globalState[DISMISSED_KEY]).toBe(true)
  })

  test("dismissal survives, so the prompt is not shown again", async () => {
    setupMcWorkspace(true)
    mockVscodeState.showInformationMessageReturn = "Don't show again"
    await showCompactFoldersPrompt()
    await new Promise((r) => setTimeout(r, 10))

    mockVscodeState.showInformationMessage = undefined
    await showCompactFoldersPrompt()
    expect(mockVscodeState.showInformationMessage).toBeUndefined()
  })
})
