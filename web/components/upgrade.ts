"use client"
import * as React from "react"

/** Opens the upgrade / pricing modal from anywhere in the site. */
export const UpgradeCtx = React.createContext<() => void>(() => {})
export const useUpgrade = () => React.useContext(UpgradeCtx)
