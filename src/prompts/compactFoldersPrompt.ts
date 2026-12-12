import * as vscode from "vscode"
import { isMinecraftWorkspace } from "../dynamicIcons/workspace"
import { logger } from "../common/logger"
import { dismiss, isDismissed } from "./dismissals"

const DISMISSED_KEY = "mc-dp-icons.compactFoldersPromptDismissed"

const GLOBAL = "Disable globally"
const WORKSPACE = "Disable in workspace"
const NEVER = "Don't show again"

export async function showCompactFoldersPrompt() {
  if (isDismissed(DISMISSED_KEY)) {
    return
  }

  const isMinecraft = await isMinecraftWorkspace()
  if (!isMinecraft) {
    return
  }

  const explorerConfig = vscode.workspace.getConfiguration("explorer")
  if (!explorerConfig.get<boolean>("compactFolders")) {
    return
  }

  try {
    const selection = await vscode.window.showInformationMessage(
      "Get the best Datapack Icons experience by disabling 'Compact Folders'. Disable setting?",
      { modal: false },
      GLOBAL,
      WORKSPACE,
      NEVER
    )

    if (selection === GLOBAL) {
      await explorerConfig.update("compactFolders", false, vscode.ConfigurationTarget.Global)
    } else if (selection === WORKSPACE) {
      await explorerConfig.update("compactFolders", false, vscode.ConfigurationTarget.Workspace)
    } else if (selection === NEVER) {
      await dismiss(DISMISSED_KEY)
    }
  } catch (error) {
    logger.error(error, "failed to apply compact-folders prompt choice")
  }
}
