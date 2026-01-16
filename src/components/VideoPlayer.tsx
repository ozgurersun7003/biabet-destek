'use client'

import { useEffect, useRef, useState } from 'react'
import { useVideo } from '@/contexts/VideoContext'
import { usePathname } from 'next/navigation'

interface VideoPlayerProps {
  slug: string
  title: string
  category: string
}

export default function VideoPlayer({ slug, title, category }: VideoPlayerProps) {
  const { setActiveVideo, activeVideo, videoState, updateVideoState } = useVideo()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [videoExists, setVideoExists] = useState<boolean | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const pathname = usePathname()

  // Sadece "Para Yatırma" kategorisinde göster
  if (category !== 'Para Yatırma') {
    return null
  }

  const videoPath = `/vid/${slug}.mp4`
  const videoWebmPath = `/vid/${slug}.webm`

  useEffect(() => {
    // Video dosyasının varlığını kontrol et
    const checkVideoExists = async () => {
      try {
        const response = await fetch(videoPath, { method: 'HEAD' })
        if (response.ok) {
          setVideoExists(true)
        } else {
          // WebM formatını dene
          const webmResponse = await fetch(videoWebmPath, { method: 'HEAD' })
          if (webmResponse.ok) {
            setVideoExists(true)
          } else {
            setVideoExists(false)
          }
        }
      } catch {
        setVideoExists(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkVideoExists()
  }, [videoPath, videoWebmPath])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoExists) return

    // Video state'i senkronize et
    if (activeVideo?.slug === slug) {
      video.currentTime = videoState.currentTime
      video.volume = videoState.volume
      if (videoState.isPlaying) {
        video.play().catch(() => {
          // Autoplay engellendi, sessiz başlat
          video.muted = true
          video.play().catch(() => {})
        })
      }
    }

    const handleTimeUpdate = () => {
      if (activeVideo?.slug === slug) {
        updateVideoState({ currentTime: video.currentTime })
      }
    }

    const handlePlay = () => {
      if (activeVideo?.slug === slug) {
        updateVideoState({ isPlaying: true })
      }
    }

    const handlePause = () => {
      if (activeVideo?.slug === slug) {
        updateVideoState({ isPlaying: false })
      }
    }

    const handleVolumeChange = () => {
      if (activeVideo?.slug === slug) {
        updateVideoState({ volume: video.volume })
      }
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
  }, [slug, activeVideo, videoState, updateVideoState, videoExists])

  useEffect(() => {
    // Sayfa değiştiğinde video'yu context'e kaydet
    if (videoExists && pathname === `/detail/${slug}`) {
      setActiveVideo({
        slug,
        src: videoPath,
        title,
      })
    }
  }, [slug, title, videoPath, videoExists, pathname, setActiveVideo])

  if (isLoading) {
    return null
  }

  if (!videoExists) {
    return (
      <div className="video-section video-placeholder">
        <div className="video-placeholder-content">
          <svg
            width="64"
            height="64"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ opacity: 0.5, marginBottom: '16px' }}
          >
            <polygon points="5 3 19 12 5 21 5 3" />
          </svg>
          <p className="video-placeholder-text">Video anlatım yakında eklenecektir</p>
        </div>
      </div>
    )
  }

  return (
    <div className="video-section">
      <div className="video-container">
        <h2 className="video-section-title">📹 Video Anlatım</h2>
        <div className="video-wrapper">
          <video
            ref={videoRef}
            src={videoPath}
            controls
            preload="metadata"
            className="video-player"
            playsInline
          >
            <source src={videoPath} type="video/mp4" />
            <source src={videoWebmPath} type="video/webm" />
            Tarayıcınız video oynatmayı desteklemiyor.
          </video>
        </div>
      </div>
    </div>
  )
}
