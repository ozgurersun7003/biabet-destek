'use client'

import { useEffect, useRef, useState } from 'react'
import { useVideo } from '@/contexts/VideoContext'
import { usePathname } from 'next/navigation'

export default function PictureInPicture() {
  const { activeVideo, isPiPMode, closePiP, togglePiP, videoState, updateVideoState } = useVideo()
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [isFullscreen, setIsFullscreen] = useState(false)
  const pathname = usePathname()

  // Sayfa değiştiğinde otomatik PiP modunu aktif et
  useEffect(() => {
    if (activeVideo && pathname !== `/detail/${activeVideo.slug}` && !isPiPMode) {
      // Kullanıcı başka sayfaya geçtiğinde ve video aktifse PiP moduna geç
      if (videoState.isPlaying || videoState.currentTime > 0) {
        togglePiP()
      }
    } else if (activeVideo && pathname === `/detail/${activeVideo.slug}` && isPiPMode) {
      // Kullanıcı video sayfasına geri döndüğünde PiP modunu kapat
      togglePiP()
    }
  }, [pathname, activeVideo, isPiPMode, videoState.isPlaying, videoState.currentTime, togglePiP])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeVideo) return

    // Video state'i senkronize et
    video.currentTime = videoState.currentTime
    video.volume = videoState.volume
    if (videoState.isPlaying) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }

    const handleTimeUpdate = () => {
      updateVideoState({ currentTime: video.currentTime })
    }

    const handlePlay = () => {
      updateVideoState({ isPlaying: true })
    }

    const handlePause = () => {
      updateVideoState({ isPlaying: false })
    }

    const handleVolumeChange = () => {
      updateVideoState({ volume: video.volume })
    }

    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)
    video.addEventListener('volumechange', handleVolumeChange)

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
      video.removeEventListener('volumechange', handleVolumeChange)
    }
  }, [activeVideo, videoState, updateVideoState])

  // Dragging logic
  useEffect(() => {
    if (!isDragging) return

    const handleMouseMove = (e: MouseEvent) => {
      const newX = e.clientX - dragStart.x
      const newY = e.clientY - dragStart.y

      const maxX = window.innerWidth - 320
      const maxY = window.innerHeight - 180

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, dragStart])

  // Touch events for mobile
  useEffect(() => {
    if (!isDragging || !containerRef.current) return

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault()
      const touch = e.touches[0]
      const newX = touch.clientX - dragStart.x
      const newY = touch.clientY - dragStart.y

      const maxX = window.innerWidth - 320
      const maxY = window.innerHeight - 180

      setPosition({
        x: Math.max(0, Math.min(newX, maxX)),
        y: Math.max(0, Math.min(newY, maxY)),
      })
    }

    const handleTouchEnd = () => {
      setIsDragging(false)
    }

    window.addEventListener('touchmove', handleTouchMove, { passive: false })
    window.addEventListener('touchend', handleTouchEnd)

    return () => {
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isDragging, dragStart])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setDragStart({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    })
    setPosition({
      x: rect.left,
      y: rect.top,
    })
    setIsDragging(true)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!containerRef.current) return
    const touch = e.touches[0]
    const rect = containerRef.current.getBoundingClientRect()
    setDragStart({
      x: touch.clientX - rect.left,
      y: touch.clientY - rect.top,
    })
    setPosition({
      x: rect.left,
      y: rect.top,
    })
    setIsDragging(true)
  }

  const handleFullscreen = () => {
    if (!videoRef.current) return

    if (!isFullscreen) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen()
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen()
      }
    }
    setIsFullscreen(!isFullscreen)
  }

  // Initial position (sağ alt köşe)
  useEffect(() => {
    if (isPiPMode && position.x === 0 && position.y === 0) {
      setPosition({
        x: window.innerWidth - 340,
        y: window.innerHeight - 200,
      })
    }
  }, [isPiPMode])

  if (!activeVideo || (!isPiPMode && pathname === `/detail/${activeVideo.slug}`)) {
    return null
  }

  return (
    <div
      ref={containerRef}
      className={`pip-container ${isDragging ? 'dragging' : ''}`}
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        zIndex: 9999,
      }}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      <div className="pip-header">
        <span className="pip-title">{activeVideo.title}</span>
        <div className="pip-controls">
          <button
            className="pip-button"
            onClick={handleFullscreen}
            aria-label="Tam ekran"
            title="Tam ekran"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {isFullscreen ? (
                <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3" />
              ) : (
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              )}
            </svg>
          </button>
          <button
            className="pip-button"
            onClick={closePiP}
            aria-label="Kapat"
            title="Kapat"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>
      <div className="pip-video-wrapper">
        <video
          ref={videoRef}
          src={activeVideo.src}
          controls
          className="pip-video"
          playsInline
        >
          Tarayıcınız video oynatmayı desteklemiyor.
        </video>
      </div>
      <div className="pip-volume-control">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          {videoState.volume === 0 ? (
            <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" />
          ) : videoState.volume < 0.5 ? (
            <>
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
            </>
          ) : (
            <>
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07M12.78 11.22a3 3 0 0 1 0 4.24" />
            </>
          )}
        </svg>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={videoState.volume}
          onChange={(e) => {
            const volume = parseFloat(e.target.value)
            if (videoRef.current) {
              videoRef.current.volume = volume
            }
            updateVideoState({ volume })
          }}
          className="pip-volume-slider"
        />
      </div>
    </div>
  )
}
