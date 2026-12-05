'use client'

import { motion } from 'framer-motion'
import type { Question } from '@/lib/game/types'

interface QuestionDisplayProps {
  question: Question
  onAnswer: (answer: number) => void
  disabled?: boolean
  selectedAnswer?: number | null
  showResult?: boolean
}

export function QuestionDisplay({
  question,
  onAnswer,
  disabled = false,
  selectedAnswer = null,
  showResult = false,
}: QuestionDisplayProps) {
  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Question expression */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="game-question-heading text-center mb-3 sm:mb-4"
      >
        <div className="inline-block bg-card rounded-2xl px-5 sm:px-8 py-3 sm:py-4 shadow-lg border-2 border-primary/20">
          <span className="text-3xl sm:text-4xl font-bold text-foreground">
            {question.expression} = ?
          </span>
        </div>
      </motion.div>
      
      {/* Answer options */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        {question.options.map((option, index) => {
          const isSelected = selectedAnswer === option
          const isCorrect = option === question.correctAnswer
          const showCorrect = showResult && isCorrect
          const showWrong = showResult && isSelected && !isCorrect
          
          return (
            <motion.button
              key={`${question.id}-${option}`}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              whileHover={!disabled ? { scale: 1.05 } : {}}
              whileTap={!disabled ? { scale: 0.95 } : {}}
              onClick={() => !disabled && onAnswer(option)}
              disabled={disabled}
              className={`
                game-choice-button relative px-3 py-3 sm:p-4 rounded-2xl text-2xl sm:text-3xl font-bold transition-all
                ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}
                ${
                  showCorrect
                    ? 'bg-green-500 text-white border-4 border-green-600 shadow-lg shadow-green-500/30'
                    : showWrong
                    ? 'bg-red-500 text-white border-4 border-red-600 shadow-lg shadow-red-500/30'
                    : isSelected
                    ? 'bg-primary text-primary-foreground border-4 border-primary shadow-lg'
                    : 'bg-card text-card-foreground border-2 border-border hover:border-primary/50 hover:shadow-md'
                }
              `}
            >
              {option}
              
              {/* Feedback icons */}
              {showCorrect && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center text-green-500 text-xl shadow-md"
                >
                  ✓
                </motion.span>
              )}
              {showWrong && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center text-red-500 text-xl shadow-md"
                >
                  ✗
                </motion.span>
              )}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
