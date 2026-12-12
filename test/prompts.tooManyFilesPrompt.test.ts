/// <reference types="bun-types" />
import { mock, describe, test, expect, beforeAll, beforeEach } from "bun:test"
import { mockVscodeState, createMockVscode, resetMockState } from "./helpers"

mock.module("vscode", createMockVscode)

let warnAboutTooManyFiles: () => void
let isDismissed: (key: string) => boolean
let setExtensionContext: (context: unknown) => void

const DISMISSED_KEY = "mc-dp-icons.tooManyFilesPromptDismissed"

beforeAll(async () => {
  const prompt = await import("../src/prompts/tooManyFilesPrompt")
  const dismissals = await import("../src/prompts/dismissals")
  warnAboutTooManyFiles = prompt.warnAboutTooManyFiles
  isDismissed = dismissals.isDismissed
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

describe("warnAboutTooManyFiles", () => {
  test("shows warning when dismissed flag is false", () => {
    warnAboutTooManyFiles()
    expect(mockVscodeState.showWarningMessage).toContain("Too many files")
  })

  test("does not show warning when dismissed flag is true", () => {
    mockVscodeState.globalState[DISMISSED_KEY] = true
    warnAboutTooManyFiles()
    expect(mockVscodeState.showWarningMessage).toBeUndefined()
  })

  test("shows correct warning message", () => {
    warnAboutTooManyFiles()
    expect(mockVscodeState.showWarningMessage).toBe(
      "Too many files in subsubfolders (Over 1024). Subfolder icons feature might not work properly. Would you like to disable this feature?"
    )
  })

  test("'Disable Globally' click sets subfolderIcons global", async () => {
    mockVscodeState.showWarningMessageReturn = "Disable Globally"
    warnAboutTooManyFiles()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.configStore["mc-dp-icons.subfolderIcons"]).toBe(false)
  })

  test("'Disable in This Workspace' click sets subfolderIcons workspace", async () => {
    mockVscodeState.showWarningMessageReturn = "Disable in This Workspace"
    warnAboutTooManyFiles()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.configStore["mc-dp-icons.subfolderIcons"]).toBe(false)
  })

  test("'Don\\'t show again' click persists the dismissal in globalState", async () => {
    mockVscodeState.showWarningMessageReturn = "Don't show again"
    warnAboutTooManyFiles()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.globalState[DISMISSED_KEY]).toBe(true)
    expect(isDismissed(DISMISSED_KEY)).toBe(true)
  })

  test("'Don\\'t show again' click does not depend on a declared setting", async () => {
    mockVscodeState.showWarningMessageReturn = "Don't show again"
    warnAboutTooManyFiles()
    await new Promise((r) => setTimeout(r, 10))
    expect(mockVscodeState.configStore[DISMISSED_KEY]).toBeUndefined()
  })

  test("dismissal survives, so a second update stays silent", async () => {
    mockVscodeState.showWarningMessageReturn = "Don't show again"
    warnAboutTooManyFiles()
    await new Promise((r) => setTimeout(r, 10))

    mockVscodeState.showWarningMessage = undefined
    warnAboutTooManyFiles()
    expect(mockVscodeState.showWarningMessage).toBeUndefined()
  })
})
