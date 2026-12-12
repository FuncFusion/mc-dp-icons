import * as vscode from "vscode"
import { logger } from "../common/logger"

let extensionContext: vscode.ExtensionContext | undefined

export function setExtensionContext(context: vscode.ExtensionContext) {
  extensionContext = context
}

export function isDismissed(key: string): boolean {
  return extensionContext?.globalState.get<boolean>(key, false) ?? false
}

export function dismiss(key: string): Thenable<void> {
  if (!extensionContext) {
    logger.error(new Error("extension context not initialized"), `cannot persist dismissal: ${key}`)
    return Promise.resolve()
  }
  return extensionContext.globalState.update(key, true)
}
