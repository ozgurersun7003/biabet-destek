'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

interface VideoInfo {
  slug: string
  src: string
  title: string
}

interface VideoState {
  currentTime: number
  isPlaying: boolean
  volume: number
}

interface VideoContextType {
  activeVideo: VideoInfo | null
  isPiPMode: boolean
  videoState: VideoState
  setActiveVideo: (video: VideoInfo | null) => void
  togglePiP: () => void
  closePiP: () => void
  updateVideoState: (state: Partial<VideoState>) => void
}

const VideoContext = createContext<VideoContextType | undefined>(undefined)

export function VideoProvider({ children }: { children: ReactNode }) {
  const [activeVideo, setActiveVideoState] = useState<VideoInfo | null>(null)
  const [isPiPMode, setIsPiPMode] = useState(false)
  const [videoState, setVideoState] = useState<VideoState>({
    currentTime: 0,
    isPlaying: false,
    volume: 1,
  })

  const setActiveVideo = useCallback((video: VideoInfo | null) => {
    setActiveVideoState(video)
    if (video) {
      setIsPiPMode(false)
    }
  }, [])

  const togglePiP = useCallback(() => {
    setIsPiPMode((prev) => !prev)
  }, [])

  const closePiP = useCallback(() => {
    setIsPiPMode(false)
    setActiveVideoState(null)
    setVideoState({
      currentTime: 0,
      isPlaying: false,
      volume: 1,
    })
  }, [])

  const updateVideoState = useCallback((state: Partial<VideoState>) => {
    setVideoState((prev) => ({ ...prev, ...state }))
  }, [])

  return (
    <VideoContext.Provider
      value={{
        activeVideo,
        isPiPMode,
        videoState,
        setActiveVideo,
        togglePiP,
        closePiP,
        updateVideoState,
      }}
    >
      {children}
    </VideoContext.Provider>
  )
}

export function useVideo() {
  const context = useContext(VideoContext)
  if (context === undefined) {
    throw new Error('useVideo must be used within a VideoProvider')
  }
  return context
}
