/** England primary mathematics programme-of-study outline, for topic routing.
 * A year label means a suitable introduction or practice year, not an exhaustive
 * interpretation of the statutory national curriculum. Audit against DfE before release.
 */
export type PrimaryYear = 1 | 2 | 3 | 4 | 5 | 6
export type MathsTopic =
  | 'place-value' | 'addition-subtraction' | 'multiplication-division'
  | 'fractions' | 'decimals' | 'percentages' | 'measurement'
  | 'time-money' | 'geometry' | 'statistics' | 'ratio' | 'algebra'
export interface CurriculumObjective {
  id: string
  year: PrimaryYear
  topic: MathsTopic
  description: string
}
const objectives = (year: PrimaryYear, entries: [MathsTopic, string][]): CurriculumObjective[] =>
  entries.map(([topic, description], index) => ({
    id: `eng-maths-y${year}-${topic}-${index + 1}`,
    year, topic, description,
  }))
export const PRIMARY_MATHS_OBJECTIVES: readonly CurriculumObjective[] = [
  ...objectives(1, [
    ['place-value', 'Count, compare and order numbers to 100'],
    ['addition-subtraction', 'Number bonds and addition/subtraction within 20'],
    ['multiplication-division', 'Solve simple grouping and sharing problems'],
    ['fractions', 'Recognise halves and quarters'],
    ['measurement', 'Compare length, mass and capacity'],
    ['time-money', 'Recognise coins and tell time to the hour and half hour'],
    ['geometry', 'Recognise common 2D and 3D shapes'],
  ]),
  ...objectives(2, [
    ['place-value', 'Read and partition two-digit numbers'],
    ['addition-subtraction', 'Add and subtract two-digit numbers'],
    ['multiplication-division', '2, 5 and 10 times tables and grouping'],
    ['fractions', 'Find simple fractions of shapes and quantities'],
    ['measurement', 'Compare and measure standard units'],
    ['time-money', 'Calculate simple money amounts and tell time to five minutes'],
    ['geometry', 'Recognise and describe shapes, symmetry and turns'],
    ['statistics', 'Interpret pictograms and simple charts'],
  ]),
  ...objectives(3, [
    ['place-value', 'Read and compare three-digit numbers'],
    ['addition-subtraction', 'Column addition and subtraction'],
    ['multiplication-division', '3, 4 and 8 times tables'],
    ['fractions', 'Recognise, compare and find unit fractions'],
    ['measurement', 'Perimeter and metric measures'],
    ['time-money', '12-hour and 24-hour clock problems'],
    ['geometry', 'Angles, horizontal and vertical lines'],
    ['statistics', 'Interpret bar charts and tables'],
  ]),
  ...objectives(4, [
    ['place-value', 'Order four-digit numbers and round to the nearest 10, 100 or 1000'],
    ['addition-subtraction', 'Solve multi-step arithmetic problems'],
    ['multiplication-division', 'Recall multiplication facts up to 12 by 12'],
    ['fractions', 'Recognise equivalent fractions'],
    ['decimals', 'Tenths and hundredths'],
    ['measurement', 'Area and perimeter of rectilinear shapes'],
    ['time-money', 'Convert between time units and solve money problems'],
    ['geometry', 'Properties of quadrilaterals, angles and coordinates'],
    ['statistics', 'Interpret bar charts and time graphs'],
  ]),
  ...objectives(5, [
    ['place-value', 'Large numbers, negative numbers and rounding'],
    ['addition-subtraction', 'Multi-step calculations and estimation'],
    ['multiplication-division', 'Multiply and divide up to four digits'],
    ['fractions', 'Equivalent fractions, mixed numbers and fraction calculations'],
    ['decimals', 'Read and calculate with decimals'],
    ['percentages', 'Recognise percentage equivalents'],
    ['measurement', 'Convert metric units, area and volume'],
    ['geometry', 'Angles, coordinates and shape transformations'],
    ['statistics', 'Read and interpret line graphs and tables'],
  ]),
  ...objectives(6, [
    ['place-value', 'Read, order and round numbers up to ten million'],
    ['addition-subtraction', 'Multi-step problems with whole numbers and decimals'],
    ['multiplication-division', 'Long multiplication, division and order of operations'],
    ['fractions', 'Calculate with fractions and mixed numbers'],
    ['decimals', 'Calculate with decimals to three decimal places'],
    ['percentages', 'Calculate percentages of amounts'],
    ['measurement', 'Convert units; area and volume'],
    ['geometry', 'Angles, coordinates and circles'],
    ['statistics', 'Pie charts, line graphs and mean'],
    ['ratio', 'Solve ratio and proportion problems'],
    ['algebra', 'Solve simple equations and formulae'],
  ]),
]
export function objectivesForYear(year: PrimaryYear) {
  return PRIMARY_MATHS_OBJECTIVES.filter(objective => objective.year === year)
}
