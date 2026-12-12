import * as vscode from "vscode"
import { changeGlobalConfig, changeWorkspaceConfig } from "../configuration/configManager"
import { logger } from "../common/logger"
import { dismiss, isDismissed } from "./dismissals"

const DISMISSED_KEY = "mc-dp-icons.tooManyFilesPromptDismissed"

const GLOBAL = "Disable Globally"
const WORKSPACE = "Disable in This Workspace"
const NEVER = "Don't show again"

export function warnAboutTooManyFiles() {
  if (isDismissed(DISMISSED_KEY)) {
    return
  }

  const warningMessage = "Too many files in subsubfolders (Over 1024). Subfolder icons feature might not work properly. Would you like to disable this feature?"

  void applyChoice(warningMessage)
}

async function applyChoice(warningMessage: string) {
  try {
    const selection = await vscode.window.showWarningMessage(
      warningMessage,
      { modal: false },
      GLOBAL,
      WORKSPACE,
      NEVER
    )

    if (selection === GLOBAL) {
      await changeGlobalConfig("mc-dp-icons.subfolderIcons", false)
    } else if (selection === WORKSPACE) {
      await changeWorkspaceConfig("mc-dp-icons.subfolderIcons", false)
    } else if (selection === NEVER) {
      await dismiss(DISMISSED_KEY)
    }
  } catch (error) {
    logger.error(error, "failed to apply too-many-files prompt choice")
  }
}
