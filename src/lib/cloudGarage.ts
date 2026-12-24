import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import type { Build } from '../data/builds'
import { db, isCloudEnabled } from './firebase'

const BUILDS_STORAGE = 'nocturne-garage-builds'
const LIKES_STORAGE = 'nocturne_liked_builds'
const LIKE_COUNTS_STORAGE = 'nocturne_likes'

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    localStorage.removeItem(key)
    return fallback
  }
}

export function readLocalBuilds(): Build[] {
  return readJson<Build[]>(BUILDS_STORAGE, [])
}

export function writeLocalBuilds(builds: Build[]) {
  localStorage.setItem(BUILDS_STORAGE, JSON.stringify(builds))
}

export function subscribeToGarage(onBuilds: (builds: Build[]) => void, onError?: (error: Error) => void): Unsubscribe {
  if (!db || !isCloudEnabled) {
    onBuilds(readLocalBuilds())
    return () => undefined
  }
  return onSnapshot(
    query(collection(db, 'builds'), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const builds = snapshot.docs.map((snapshotDoc) => {
        const data = snapshotDoc.data() as Build
        return { ...data, id: data.id || snapshotDoc.id, cloudDocId: snapshotDoc.id, isCloud: true }
      })
      onBuilds(builds)
    },
    (error) => {
      onBuilds(readLocalBuilds())
      onError?.(error)
    },
  )
}

export async function saveCloudBuild(build: Build): Promise<Build | null> {
  if (!db || !isCloudEnabled) return null
  try {
    const docRef = await addDoc(collection(db, 'builds'), {
      ...build,
      isCloud: true,
      createdAt: serverTimestamp(),
    })
    return { ...build, isCloud: true, cloudDocId: docRef.id }
  } catch {
    return null
  }
}

export async function deleteCloudBuild(build: Build): Promise<boolean> {
  if (!db || !isCloudEnabled || !build.cloudDocId) return false
  try {
    await deleteDoc(doc(db, 'builds', build.cloudDocId))
    return true
  } catch {
    return false
  }
}

export function readLikedIds(): string[] {
  return readJson<string[]>(LIKES_STORAGE, [])
}

export function readLocalLikeCounts(): Record<string, number> {
  return readJson<Record<string, number>>(LIKE_COUNTS_STORAGE, {})
}

export function subscribeToLikes(onCounts: (counts: Record<string, number>) => void): Unsubscribe {
  if (!db || !isCloudEnabled) {
    onCounts(readLocalLikeCounts())
    return () => undefined
  }
  return onSnapshot(
    collection(db, 'buildLikes'),
    (snapshot) => {
      const counts: Record<string, number> = {}
      snapshot.docs.forEach((snapshotDoc) => {
        const data = snapshotDoc.data() as { count?: number }
        counts[snapshotDoc.id] = Math.max(0, Number(data.count ?? 0))
      })
      onCounts(counts)
    },
    () => onCounts(readLocalLikeCounts()),
  )
}

export async function toggleCloudLike(buildId: string, currentCount: number, liked: boolean): Promise<boolean> {
  if (!db || !isCloudEnabled) return false
  try {
    await setDoc(
      doc(db, 'buildLikes', buildId),
      { count: liked && currentCount <= 1 ? 0 : increment(liked ? -1 : 1) },
      { merge: true },
    )
    return true
  } catch {
    return false
  }
}

export function writeLocalLike(buildId: string, liked: boolean, currentCount: number) {
  const likedIds = readLikedIds()
  const nextLiked = liked
    ? likedIds.filter((id) => id !== buildId)
    : [...likedIds.filter((id) => id !== buildId), buildId]
  localStorage.setItem(LIKES_STORAGE, JSON.stringify(nextLiked))
  const counts = readLocalLikeCounts()
  counts[buildId] = Math.max(0, currentCount + (liked ? -1 : 1))
  localStorage.setItem(LIKE_COUNTS_STORAGE, JSON.stringify(counts))
  return { liked: !liked, count: counts[buildId] }
}
