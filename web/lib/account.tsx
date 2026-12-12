"use client"

// Account state: who is signed in, their plan, how many scans they've used, and their scan history.
// With Firebase configured it uses Google sign-in + Firestore; without it, a local demo mode (localStorage),
// so the app can be demoed before the Firebase project exists.
import * as React from "react"
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from "firebase/auth"
import {
  collection, deleteDoc, doc, getDoc, increment, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch,
  type Timestamp,
} from "firebase/firestore"
import { setTokenGetter } from "./api"
import { fb, firebaseReady } from "./firebase"

export const FREE_LIMIT = 5
export type Plan = "free" | "pro" | "business"
export type Kind = "bill" | "contract"

export interface Profile { name: string; email: string; photo?: string; plan: Plan; scansUsed: number }
export interface ScanRecord { id: string; kind: Kind; title: string; headline: string; score?: number; createdAt: number; payload: string }
export type NewScan = Omit<ScanRecord, "id" | "createdAt">

interface Account {
  ready: boolean
  mode: "firebase" | "demo"
  uid: string | null
  profile: Profile | null
  scans: ScanRecord[]
  remaining: number // Infinity on paid plans
  signIn: () => Promise<void>
  signOut: () => Promise<void>
  getToken: () => Promise<string | null>
  recordScan: (s: NewScan) => Promise<string>
  deleteScan: (id: string) => Promise<void>
  upgrade: (plan: Exclude<Plan, "free">) => Promise<void>
}

const Ctx = React.createContext<Account | null>(null)
export const useAccount = () => {
  const a = React.useContext(Ctx)
  if (!a) throw new Error("useAccount outside AccountProvider")
  return a
}

const remainingFor = (p: Profile | null) => (!p ? 0 : p.plan === "free" ? Math.max(0, FREE_LIMIT - p.scansUsed) : Infinity)

// ---------------------------------------------------------------- Firebase mode
function useFirebaseAccount(): Account {
  const [ready, setReady] = React.useState(false)
  const [user, setUser] = React.useState<User | null>(null)
  const [profile, setProfile] = React.useState<Profile | null>(null)
  const [scans, setScans] = React.useState<ScanRecord[]>([])

  React.useEffect(() => {
    const { auth, db } = fb()
    let unsubs: (() => void)[] = []
    const off = onAuthStateChanged(auth, async (u) => {
      unsubs.forEach((f) => f()); unsubs = []
      setUser(u); setProfile(null); setScans([])
      if (u) {
        const ref = doc(db, "users", u.uid)
        if (!(await getDoc(ref)).exists()) {
          await setDoc(ref, { name: u.displayName ?? "", email: u.email ?? "", photo: u.photoURL ?? "", plan: "free", scansUsed: 0, createdAt: serverTimestamp() })
        }
        unsubs.push(onSnapshot(ref, (s) => setProfile(s.data() as Profile)))
        unsubs.push(onSnapshot(query(collection(ref, "scans"), orderBy("createdAt", "desc"), limit(50)), (qs) =>
          setScans(qs.docs.map((d) => {
            const v = d.data()
            return { ...(v as Omit<ScanRecord, "id" | "createdAt">), id: d.id, createdAt: (v.createdAt as Timestamp | null)?.toMillis?.() ?? Date.now() }
          })),
        ))
      }
      setReady(true)
    })
    return () => { off(); unsubs.forEach((f) => f()) }
  }, [])

  return {
    ready, mode: "firebase", uid: user?.uid ?? null, profile, scans, remaining: remainingFor(profile),
    signIn: async () => { await signInWithPopup(fb().auth, new GoogleAuthProvider()) },
    signOut: () => fbSignOut(fb().auth),
    getToken: async () => (user ? user.getIdToken() : null),
    recordScan: async (s) => {
      const { db } = fb()
      const userRef = doc(db, "users", user!.uid)
      const scanRef = doc(collection(userRef, "scans"))
      const batch = writeBatch(db) // scan + counter in one atomic write, checked by firestore.rules
      batch.set(scanRef, { ...s, createdAt: serverTimestamp() })
      batch.update(userRef, { scansUsed: increment(1) })
      await batch.commit()
      return scanRef.id
    },
    deleteScan: (id) => deleteDoc(doc(fb().db, "users", user!.uid, "scans", id)),
    upgrade: (plan) => updateDoc(doc(fb().db, "users", user!.uid), { plan, planSource: "demo", planSince: serverTimestamp() }),
  }
}

// ---------------------------------------------------------------- local demo mode
const KEY = "pasbaan-demo"
function useDemoAccount(): Account {
  const [state, setState] = React.useState<{ profile: Profile | null; scans: ScanRecord[] }>({ profile: null, scans: [] })
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    try { const s = localStorage.getItem(KEY); if (s) setState(JSON.parse(s)) } catch {}
    setReady(true)
  }, [])
  const save = (next: typeof state) => { setState(next); localStorage.setItem(KEY, JSON.stringify(next)) }
  const p = state.profile
  return {
    ready, mode: "demo", uid: p ? "demo" : null, profile: p, scans: state.scans, remaining: remainingFor(p),
    signIn: async () => save({ ...state, profile: p ?? { name: "Demo User", email: "demo@pasbaan.pk", plan: "free", scansUsed: 0 } }),
    signOut: async () => save({ profile: null, scans: [] }),
    getToken: async () => null,
    recordScan: async (s) => {
      const id = Math.random().toString(36).slice(2)
      save({ profile: { ...p!, scansUsed: p!.scansUsed + 1 }, scans: [{ ...s, id, createdAt: Date.now() }, ...state.scans] })
      return id
    },
    deleteScan: async (id) => save({ ...state, scans: state.scans.filter((x) => x.id !== id) }),
    upgrade: async (plan) => save({ ...state, profile: { ...p!, plan } }),
  }
}

const useAccountImpl = firebaseReady ? useFirebaseAccount : useDemoAccount

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const account = useAccountImpl()
  React.useEffect(() => setTokenGetter(account.getToken))
  return <Ctx.Provider value={account}>{children}</Ctx.Provider>
}
