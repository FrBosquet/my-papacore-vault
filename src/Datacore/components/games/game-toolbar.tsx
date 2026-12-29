import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import type { IconName } from 'papacore'
import { usePendingUpdate } from '../../hooks/pending'
import { classMerge } from '../../utils/classMerge'
import {
  type GameState,
  getGameState,
  parseOptionalNumber,
} from '../../utils/games'
import {
  type FrontmatterChanges,
  getFrontmatterValue,
} from '../../utils/markdown'
import { getShownValue, updatePage } from '../../utils/pending'
import { isPhone } from '../../utils/platform'
import {
  getHLTBUrl,
  getInstantGamingUrl,
  getMetacriticUrl,
} from '../../utils/services'
import { getTodayDatetime } from '../../utils/time'
import { Button } from '../shared/button'
import { ContextMenu, type ContextOption } from '../shared/context-menu'
import { Dialog, useDialog } from '../shared/dialog'
import { InputField } from '../shared/input-field'
import { LoadingIcon } from '../shared/loading-icon'
import { Toolbar } from '../shared/toolbar'
import {
  getToolbarIconClassName,
  getToolbarPillClassName,
  getToolbarTriggerClassName,
} from '../shared/toolbar-pill'
import { ModalHeader } from '../shared/typography'
import { GameStudioModal } from './game-studio/game-studio-modal'

const STATE_META: Record<
  GameState,
  { label: string; icon: IconName; className: string }
> = {
  backlog: {
    label: 'Backlog',
    icon: 'circle-dashed',
    className: 'bg-primary-900 text-primary-300',
  },
  bought: {
    label: 'Comprado',
    icon: 'shopping-bag',
    className: 'bg-blue-900 text-blue-300',
  },
  playing: {
    label: 'Jugando',
    icon: 'gamepad-2',
    className: 'bg-purple-900 text-purple-300',
  },
  finished: {
    label: 'Terminado',
    icon: 'trophy',
    className: 'bg-green-900 text-green-300',
  },
}

const getScoreClassName = (score: number) => {
  if (score >= 80) return 'bg-green-900 text-green-300'
  if (score >= 60) return 'bg-yellow-900 text-yellow-300'
  return 'bg-red-900 text-red-300'
}

/**
 * Bar pinned to the top of a game note: game studio, state, hours, scores and
 * a menu with the external searches. Finishing a game asks for its score and
 * the hours played.
 */
export const GameToolbar = ({ game }: { game: MarkdownPage }) => {
  const { ref: dialogRef, open, close } = useDialog()
  // The same form edits the score or also finishes the game
  const [finishing, setFinishing] = dc.useState(false)
  const phone = isPhone()

  // Values being saved are shown right away, with a spinner next to them
  const pending = usePendingUpdate(game)
  const isSaving = (...keys: string[]) =>
    pending !== undefined && keys.some((key) => key in pending)
  const isSavingState = isSaving('bought', 'start', 'end')

  const bought = Boolean(getShownValue<boolean>(game, pending, 'bought'))
  const start = getShownValue<DateTime>(game, pending, 'start')
  const end = getShownValue<DateTime>(game, pending, 'end')
  const hltb = parseOptionalNumber(getShownValue(game, pending, 'hltb'))
  const played = parseOptionalNumber(getShownValue(game, pending, 'mytime'))
  const metacritic = parseOptionalNumber(
    getShownValue(game, pending, 'metacritic')
  )
  const score = parseOptionalNumber(getShownValue(game, pending, 'score'))

  const savedScore = parseOptionalNumber(getFrontmatterValue(game, 'score'))
  const savedPlayed = parseOptionalNumber(getFrontmatterValue(game, 'mytime'))

  const state = getGameState({ bought, start, end })
  const meta = STATE_META[state]

  const update = (changes: FrontmatterChanges) => updatePage(game, changes)

  const openForm = (finish: boolean) => {
    setFinishing(finish)
    open()
  }

  const handleSubmit = (e: Event) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget as HTMLFormElement)

    close()
    update({
      score: parseOptionalNumber(formData.get('score')),
      mytime: parseOptionalNumber(formData.get('mytime')),
      ...(finishing ? { end: getTodayDatetime() } : {}),
    })
  }

  const stateOptions: ContextOption[] = []

  if (state === 'finished') {
    stateOptions.push({
      icon: 'rotate-ccw',
      label: 'Quitar fecha de fin',
      action: () => update({ end: undefined }),
    })
  } else {
    if (state === 'playing') {
      stateOptions.push({
        icon: 'circle-x',
        label: 'Quitar fecha de inicio',
        action: () => update({ start: undefined }),
      })
    } else {
      stateOptions.push({
        icon: 'play',
        label: 'Empezar hoy',
        action: () => update({ start: getTodayDatetime() }),
      })
    }

    stateOptions.push({
      icon: 'trophy',
      label: 'Terminar hoy',
      action: () => openForm(true),
    })
  }

  stateOptions.push(
    { type: 'divider' },
    {
      icon: 'shopping-bag',
      label: bought ? 'Marcar como no comprado' : 'Marcar como comprado',
      action: () => update({ bought: !bought }),
    }
  )

  const menuOptions: [ContextOption, ...ContextOption[]] = [
    {
      icon: 'star',
      label: 'Nota y horas',
      action: () => openForm(false),
    },
    { type: 'divider' },
    {
      icon: 'clock',
      label: 'How long to beat',
      action: () => window.open(getHLTBUrl(game.$name), '_blank'),
    },
    {
      icon: 'chart-no-axes-column',
      label: 'Metacritic',
      action: () => window.open(getMetacriticUrl(game.$name), '_blank'),
    },
    {
      icon: 'dollar-sign',
      label: 'Instant Gaming',
      action: () => window.open(getInstantGamingUrl(game.$name), '_blank'),
    },
  ]

  // Phones only have room for one number
  const hours = [played, hltb]
    .filter((value) => value !== undefined)
    .slice(0, phone ? 1 : 2)
    .join('/')

  const badgeClassName = classMerge(
    'flex items-center gap-1 rounded-full font-semibold whitespace-nowrap bg-primary-900 text-primary-300',
    getToolbarPillClassName()
  )
  const iconClassName = getToolbarIconClassName()

  return (
    <>
      <Toolbar className={phone ? 'gap-1' : undefined}>
        <GameStudioModal
          file={game}
          triggerProps={{
            icon: 'pencil',
            size: phone ? 'icon' : 'icon-xs',
            variant: 'ghost',
            tooltip: 'Game studio',
          }}
        />
        <ContextMenu
          variant="plain"
          className={classMerge(getToolbarTriggerClassName(), meta.className)}
          options={stateOptions as [ContextOption, ...ContextOption[]]}
          disabled={isSavingState}
        >
          <LoadingIcon
            icon={meta.icon}
            isLoading={isSavingState}
            className={iconClassName}
          />
          {/* On phones the label and both scores don't fit in one row */}
          <span
            className={phone && score !== undefined ? 'sr-only' : undefined}
          >
            {meta.label}
          </span>
        </ContextMenu>
        {hours && (
          <span
            data-label="Horas jugadas / How long to beat"
            className={badgeClassName}
          >
            <LoadingIcon
              icon="clock"
              isLoading={isSaving('mytime', 'hltb')}
              className={iconClassName}
            />
            {hours}h
          </span>
        )}
        {metacritic !== undefined && (
          <span data-label="Metacritic" className={badgeClassName}>
            <LoadingIcon
              icon="chart-no-axes-column"
              isLoading={isSaving('metacritic')}
              className={iconClassName}
            />
            {metacritic}
          </span>
        )}
        <div className="flex-1" />
        {score !== undefined && (
          <button
            type="button"
            aria-label="Cambiar nota y horas"
            className={classMerge(
              'appearance-none border-none shadow-none m-0 cursor-pointer flex items-center transition-opacity hover:opacity-80',
              getToolbarTriggerClassName(),
              'gap-1',
              getScoreClassName(score)
            )}
            onClick={() => openForm(false)}
          >
            {(!phone || isSaving('score')) && (
              <LoadingIcon
                icon="star"
                isLoading={isSaving('score')}
                className={iconClassName}
              />
            )}
            {score}
          </button>
        )}
        <ContextMenu
          variant="plain"
          className={classMerge(
            'flex size-6 items-center justify-center',
            phone && 'size-8 -mr-1.5'
          )}
          options={menuOptions}
        >
          <dc.Icon
            icon="ellipsis-vertical"
            className={phone ? 'size-5' : 'size-4'}
          />
        </ContextMenu>
      </Toolbar>
      <Dialog dialogRef={dialogRef} hideTrigger>
        <ModalHeader>
          {finishing ? `Terminar ${game.$name}` : game.$name}
        </ModalHeader>
        <form
          // Start over with the saved values when they change
          key={`${savedScore}-${savedPlayed}`}
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
        >
          <InputField
            id="score"
            label="Nota"
            helpText="De 0 a 100"
            type="number"
            defaultValue={savedScore?.toString()}
          />
          <InputField
            id="mytime"
            label="Horas jugadas"
            type="number"
            defaultValue={savedPlayed?.toString()}
          />
          <Button type="submit" className="self-end">
            {finishing ? 'Terminar' : 'Guardar'}
          </Button>
        </form>
      </Dialog>
    </>
  )
}
