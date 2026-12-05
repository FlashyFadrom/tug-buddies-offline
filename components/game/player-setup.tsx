'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { BackButton } from '@/components/ui/nav'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AVATARS, NAME_SUGGESTIONS, firstNameOnly } from '@/lib/game/types'
import { getPlayers } from '@/lib/stats'
import Link from 'next/link'
import { listChildren, useAccount } from '@/lib/account/account'
import { isLocalGrownUp, setLocalGrownUp } from '@/lib/account/local-kind'

interface PlayerSetupProps {
  /** grownUp: the player chose (or is) a grown-up profile. */
  onComplete: (name: string, avatar: string, grownUp: boolean) => void
  title?: string
  subtitle?: string
}

export function PlayerSetup({ onComplete, title = 'Choose Your Character', subtitle }: PlayerSetupProps) {
  const [name, setName] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null)
  const [step, setStep] = useState<'name' | 'avatar'>('name')
  const { user } = useAccount()
  const [known, setKnown] = useState<{ name: string; avatar: string; grownUp: boolean }[]>([])
  const [grownUp, setGrownUp] = useState(false)
  const [familyError, setFamilyError] = useState('')
  const [familyLoaded, setFamilyLoaded] = useState(false)
  const [someoneElse, setSomeoneElse] = useState(false)

  // "Who's playing?": the family's children when signed in, otherwise players seen on this device.
  useEffect(() => {
    const local = getPlayers().slice(0, 6).map(p => ({ name: p.name, avatar: p.avatar, grownUp: isLocalGrownUp(p.name) }))
    if (!user) {
      setKnown(local)
      return
    }
    listChildren()
      .then(children => {
        setKnown(children.map(c => ({ name: c.nickname, avatar: c.avatar, grownUp: c.kind === 'adult' })))
        setFamilyLoaded(true)
      })
      .catch(() => setFamilyError('Could not load your family profiles. Please try again.'))
  }, [user])
  
  const [nameNote, setNameNote] = useState('')
  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const { name: first, trimmed } = firstNameOnly(name)
    if (!first) return
    if (trimmed) {
      // Friends see this name, so keep it to a first name.
      setName(first)
      setNameNote(`Just your first name, please. We'll use "${first}".`)
      return
    }
    setName(first)
    setNameNote('')
    setStep('avatar')
  }
  
  const handleAvatarSelect = (avatar: string) => {
    setSelectedAvatar(avatar)
    if (!user) setLocalGrownUp(name.trim(), grownUp)
    onComplete(name.trim(), avatar, grownUp)
  }
  
  const handleRandomName = () => {
    const randomName = NAME_SUGGESTIONS[Math.floor(Math.random() * NAME_SUGGESTIONS.length)]
    setName(randomName)
  }
  
  // Signed-in family: children pick their profile (their grown-up's game-time settings apply).
  // A grown-up or visiting friend can choose "Someone else"; the game then asks for the parent PIN.
  if (user && !someoneElse) return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto space-y-4 text-center">
      <h2 className="text-3xl font-bold">Who is playing?</h2>
      <p className="text-sm text-muted-foreground">Tap your name to play.</p>
      {familyError && <p className="text-destructive">{familyError}</p>}
      {known.some(p => !p.grownUp) && (
        <div className="flex flex-wrap justify-center gap-3">
          {known.filter(p => !p.grownUp).map(p => (
            <button key={p.name} type="button" onClick={() => onComplete(p.name, p.avatar, false)}
              className="flex items-center gap-2 px-5 py-3 bg-card border-2 border-border rounded-2xl hover:border-primary/50">
              <span className="text-2xl">{p.avatar}</span>
              <span className="font-bold">{p.name}</span>
            </button>
          ))}
        </div>
      )}
      {known.some(p => p.grownUp) && (
        <div className="space-y-2 pt-2">
          <p className="text-sm font-semibold text-muted-foreground">Grown-ups</p>
          <div className="flex flex-wrap justify-center gap-3">
            {known.filter(p => p.grownUp).map(p => (
              <button key={p.name} type="button" onClick={() => onComplete(p.name, p.avatar, true)}
                className="flex items-center gap-2 px-5 py-3 bg-card border-2 border-dashed border-border rounded-2xl hover:border-primary/50">
                <span className="text-2xl">{p.avatar}</span>
                <span className="font-bold">{p.name}</span>
                <span className="text-xs text-muted-foreground" title="Needs the parent PIN">🔒</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {!familyLoaded && !familyError && <p className="text-muted-foreground">Loading family profiles…</p>}
      {familyLoaded && !known.length && <p className="text-muted-foreground">No family profiles added yet.</p>}
      {(familyLoaded || familyError) && (
        <button
          type="button"
          onClick={() => { setSomeoneElse(true); setGrownUp(false) }}
          className="w-full rounded-2xl border-2 border-dashed border-border px-5 py-3 font-semibold hover:border-primary/50"
        >
          🧑 Someone else: a visiting friend or another grown-up
          <span className="block text-xs font-normal text-muted-foreground">Needs the parent PIN</span>
        </button>
      )}
    </motion.div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">{title}</h2>
        {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
      </div>
      
      <AnimatePresence mode="wait">
        {step === 'name' ? (
          <motion.form
            key="name-form"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            onSubmit={handleNameSubmit}
            className="space-y-6"
          >
            {known.length > 0 && (
              <div className="space-y-2 text-center">
                <p className="text-lg font-semibold">Who&apos;s playing?</p>
                <div className="flex flex-wrap gap-2 justify-center">
                  {known.map(p => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => onComplete(p.name, p.avatar, p.grownUp)}
                      className="flex items-center gap-2 px-4 py-2 bg-card border-2 border-border rounded-2xl hover:border-primary/60 transition-colors"
                    >
                      <span className="text-2xl">{p.avatar}</span>
                      <span className="font-bold">{p.name}</span>
                      {p.grownUp && <span className="text-xs text-muted-foreground">Grown-up</span>}
                    </button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground pt-2">or someone new:</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Child or grown-up">
              {[
                { value: false, label: '🧒 Child' },
                { value: true, label: '🧑 Grown-up' },
              ].map(o => (
                <button
                  key={o.label}
                  type="button"
                  aria-pressed={grownUp === o.value}
                  onClick={() => setGrownUp(o.value)}
                  className={`rounded-2xl border-2 px-3 py-3 font-bold transition ${grownUp === o.value ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/50'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Label htmlFor="playerName" className="text-lg">
                {grownUp ? 'What should we call you?' : 'What do your friends call you?'}
              </Label>
              <Input
                id="playerName"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameNote('')
                }}
                placeholder={grownUp ? "e.g. Mum, Dad or Grandma" : "Your first name is best"}
                className="text-lg py-6 text-center"
                maxLength={24}
                autoFocus
              />
              {nameNote ? (
                <p className="text-sm font-semibold text-primary text-center">{nameNote}</p>
              ) : (
                <p className="text-xs text-muted-foreground text-center">Just your first name, never your surname. Friends you play will see it.</p>
              )}
            </div>
            
            {!grownUp && <div className="space-y-2">
            <p className="text-xs text-muted-foreground text-center">Or a fun name:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {NAME_SUGGESTIONS.slice(0, 4).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setName(suggestion)}
                  className="px-3 py-1 text-xs bg-secondary text-secondary-foreground rounded-full hover:bg-secondary/80 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
              <button
                type="button"
                onClick={handleRandomName}
                className="px-3 py-1 text-xs bg-primary/10 text-primary rounded-full hover:bg-primary/20 transition-colors"
              >
                Random
              </button>
            </div>
            </div>}
            
            <Button
              type="submit"
              size="lg"
              className="w-full text-lg py-6"
              disabled={!name.trim()}
            >
              Next: Choose Avatar
            </Button>
          </motion.form>
        ) : (
          <motion.div
            key="avatar-select"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-2">
                Hi <span className="font-bold text-foreground">{name}</span>!
              </p>
              <p className="text-muted-foreground">Pick your avatar</p>
            </div>
            
            <div className="grid grid-cols-6 gap-3">
              {AVATARS.map((avatar) => (
                <motion.button
                  key={avatar}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleAvatarSelect(avatar)}
                  className={`
                    w-12 h-12 text-3xl rounded-xl flex items-center justify-center
                    transition-all hover:bg-primary/10
                    ${selectedAvatar === avatar ? 'bg-primary/20 ring-2 ring-primary' : 'bg-secondary'}
                  `}
                >
                  {avatar}
                </motion.button>
              ))}
            </div>
            
            <div className="flex justify-center">
              <BackButton onClick={() => setStep('name')} label="Change name" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
