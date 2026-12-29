import type { Link as LinkType } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { LISTENING_KEY, months, RATING_KEY } from '../components/music/utils'
import { Button } from '../components/shared/button'
import type { ContextOption } from '../components/shared/context-menu'
import { ContextMenu } from '../components/shared/context-menu'
import { LoadingIcon } from '../components/shared/loading-icon'
import { Toolbar } from '../components/shared/toolbar'
import { usePendingUpdate } from '../hooks/pending'
import { getFile, getFileName, getLeaf } from '../utils/files'
import { getFrontmatterValue } from '../utils/markdown'
import {
  getShownValue,
  LIVE_QUERY_SETTINGS,
  updatePage,
} from '../utils/pending'
import { isPhone } from '../utils/platform'
import { openSpotifyUrl, playSpotifyUrl, toSpotifyUri } from '../utils/spotify'
import { getTodayDatetime } from '../utils/time'

const STARS = [1, 2, 3, 4, 5] as const

const SHORT_MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
]

const toListeningPeriod = (date: DateTime) => {
  return `${date.year} ${months[date.month - 1]}`
}

// Listening is stored as `YYYY Month` (e.g. `2024 October`).
const formatListeningPeriod = (listening: string) => {
  const [year, monthName] = listening.split(' ')
  const monthIndex = months.indexOf(monthName)

  if (!year || monthIndex === -1) return listening

  return `${SHORT_MONTHS[monthIndex]} ${year}`
}

export const AlbumPane = () => {
  const currentFile = dc.useCurrentFile(LIVE_QUERY_SETTINGS)
  const phone = isPhone()
  const iconSize = phone ? 'icon' : 'icon-xs'
  const textClassName = phone ? 'text-base' : 'text-xs'
  const today = getTodayDatetime()
  const currentPeriod = toListeningPeriod(today)
  const previousPeriod = toListeningPeriod(today.minus({ months: 1 }))

  const pending = usePendingUpdate(currentFile)
  const isSavingListening = pending !== undefined && LISTENING_KEY in pending
  const isSavingRating = pending !== undefined && RATING_KEY in pending

  const listening = getShownValue<string>(currentFile, pending, LISTENING_KEY)
  const albumUrl = getFrontmatterValue<string>(currentFile, 'album')
  const artists = getFrontmatterValue<LinkType[]>(currentFile, 'artist')
  const year = getFrontmatterValue<number>(currentFile, 'year')
  const rating = Number(getShownValue(currentFile, pending, RATING_KEY)) || 0
  // The star that was clicked: when removing the rating, the one it had
  const savingStar = isSavingRating
    ? rating || Number(getFrontmatterValue(currentFile, RATING_KEY))
    : undefined

  const setListening = (value: string | undefined) =>
    updatePage(currentFile, { [LISTENING_KEY]: value })
  const setRating = (value: number | undefined) =>
    updatePage(currentFile, { [RATING_KEY]: value })

  const hasListening = Boolean(listening)
  const isThisMonth = listening === currentPeriod
  const hasSpotifyUrl = Boolean(albumUrl && toSpotifyUri(albumUrl))
  const artistLinks = Array.isArray(artists) ? artists : []

  const options: ContextOption[] = []

  if (hasListening && !isThisMonth) {
    options.push({
      icon: 'calendar-check',
      label: 'Asignar a este mes',
      action: () => setListening(currentPeriod),
    })
  }

  if (!hasListening) {
    options.push({
      icon: 'calendar-minus',
      label: 'Asignar al mes anterior',
      action: () => setListening(previousPeriod),
    })
  }

  if (hasListening) {
    options.push({
      icon: 'calendar-x',
      label: 'Desasignar mes',
      action: () => setListening(undefined),
    })
  }

  if (hasSpotifyUrl && albumUrl) {
    options.push({
      icon: 'external-link',
      label: 'Ver álbum en Spotify',
      action: () => openSpotifyUrl(albumUrl),
    })
  }

  return (
    <Toolbar>
      <Button
        size={iconSize}
        variant="ghost"
        icon="house"
        tooltip="Hub"
        className="text-theme-accent hover:bg-theme-accent hover:text-primary-950"
        onClick={(e) => {
          const file = getFile('Music/Hub.md')
          if (file) getLeaf(e.ctrlKey || e.metaKey).openFile(file)
        }}
      />
      <Button
        size={iconSize}
        icon="play"
        disabled={!hasSpotifyUrl}
        onClick={() => {
          if (albumUrl) {
            playSpotifyUrl(albumUrl)
          }
        }}
      />
      {artistLinks.map((artist) => (
        <Button
          key={artist.path}
          size="sm"
          variant="ghost"
          icon="user-round"
          tooltip="Ver artista"
          className={`normal-case ${textClassName}`}
          onClick={(e) => {
            dc.app.workspace.openLinkText(
              artist.path,
              currentFile.$path,
              e.ctrlKey || e.metaKey
            )
          }}
        >
          {getFileName(artist.path)}
        </Button>
      ))}
      {year && (
        <span
          className={`flex items-center gap-1 text-primary-500 ${textClassName}`}
        >
          <dc.Icon icon="calendar" className="size-3" />
          {year}
        </span>
      )}
      <div className="flex-1" />
      {hasListening && listening ? (
        <span
          className={`flex items-center gap-1 text-primary-500 ${textClassName}`}
        >
          <LoadingIcon
            icon="calendar-check"
            isLoading={isSavingListening}
            className="size-3"
          />
          Escuchado en {formatListeningPeriod(listening)}
        </span>
      ) : (
        <Button
          size="sm"
          disabled={isSavingListening}
          className={textClassName}
          onClick={() => setListening(currentPeriod)}
        >
          <LoadingIcon icon="calendar-plus" isLoading={isSavingListening} />
          Este mes
        </Button>
      )}
      <div className="flex">
        {STARS.map((value) => (
          <Button
            key={value}
            variant="ghost"
            size={iconSize}
            tooltip={`${value}`}
            className={value <= rating ? 'text-yellow-200' : 'text-primary-600'}
            onClick={() => setRating(rating === value ? undefined : value)}
          >
            <LoadingIcon icon="star" isLoading={value === savingStar} />
          </Button>
        ))}
      </div>
      {options.length > 0 && (
        <ContextMenu
          variant="plain"
          className={`flex items-center justify-center ${phone ? 'size-8' : 'size-5'}`}
          options={options as [ContextOption, ...ContextOption[]]}
          disabled={isSavingListening}
        >
          <dc.Icon
            icon="ellipsis-vertical"
            className={phone ? 'size-5' : 'size-3'}
          />
        </ContextMenu>
      )}
    </Toolbar>
  )
}
