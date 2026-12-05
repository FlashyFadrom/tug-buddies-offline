// Little Learners (EYFS, ages 3–5). Every question is read aloud and answered by picture.
// Correct answer is always written first.
import { bank, type Row } from '../build'

const coloursShapes: Row[] = [
  ['Colours', 'Which one is red?', ['🍎 Apple', '🍌 Banana', '🥦 Broccoli'], 'Strawberries and fire engines are red too!'],
  ['Colours', 'Which one is yellow?', ['🍌 Banana', '🍇 Grapes', '🥕 Carrot'], 'The sun is often drawn yellow.'],
  ['Colours', 'Which one is green?', ['🥦 Broccoli', '🍓 Strawberry', '🍊 Orange'], 'Grass and leaves are green.'],
  ['Colours', 'Which one is orange?', ['🥕 Carrot', '🍆 Aubergine', '🥒 Cucumber'], 'Oranges are named after their colour!'],
  ['Colours', 'Which one is purple?', ['🍇 Grapes', '🍋 Lemon', '🍅 Tomato'], 'Mixing red and blue makes purple.'],
  ['Colours', 'Which one is blue?', ['💙 Blue heart', '❤️ Red heart', '💛 Yellow heart'], 'The sky and the sea often look blue.'],
  ['Colours', 'What colour is grass?', ['🟩 Green', '🟥 Red', '🟦 Blue'], 'Grass is green because of something inside it called chlorophyll.'],
  ['Colours', 'What colour is the sun in pictures?', ['🟨 Yellow', '🟪 Purple', '🟫 Brown'], 'Never look straight at the real sun — it hurts your eyes.'],
  ['Colours', 'What colour is snow?', ['⬜ White', '⬛ Black', '🟧 Orange'], 'Snow is made of tiny ice crystals.'],
  ['Colours', 'What colour is a banana when it is ready to eat?', ['🟨 Yellow', '🟦 Blue', '🟪 Purple'], 'Green bananas are not ripe yet.'],
  ['Colours', 'What colour is a strawberry?', ['🟥 Red', '🟩 Green', '⬜ White'], 'Strawberries have their seeds on the outside!'],
  ['Colours', 'Red and yellow mixed together make…', ['🟧 Orange', '🟩 Green', '🟪 Purple'], 'Red and yellow paint make orange.'],
  ['Colours', 'Blue and yellow mixed together make…', ['🟩 Green', '🟧 Orange', '🟫 Brown'], 'Blue and yellow paint make green.'],
  ['Colours', 'What colour is a fire engine in the UK?', ['🟥 Red', '🟦 Blue', '🟩 Green'], 'Fire engines are bright so people can see them coming.', { country: 'GB' }],
  ['Colours', 'Which one is pink?', ['🌸 Blossom', '🌻 Sunflower', '🍀 Clover'], 'Pink is a light red.'],
  ['Shapes', 'Which shape is a circle?', ['⚪ Circle', '🔺 Triangle', '⬛ Square'], 'A circle has no corners at all.'],
  ['Shapes', 'Which shape is a triangle?', ['🔺 Triangle', '⚪ Circle', '⭐ Star'], 'A triangle has 3 sides and 3 corners.'],
  ['Shapes', 'Which shape is a square?', ['⬛ Square', '🔺 Triangle', '⚪ Circle'], 'A square has 4 sides that are all the same length.'],
  ['Shapes', 'Which shape is a star?', ['⭐ Star', '❤️ Heart', '⚪ Circle'], 'Stars in the sky look like twinkly dots, but we draw them with points.'],
  ['Shapes', 'Which shape is a heart?', ['❤️ Heart', '⭐ Star', '🔺 Triangle'], 'We use a heart shape to show love.'],
  ['Shapes', 'How many sides does a triangle have?', ['3️⃣ Three', '4️⃣ Four', '5️⃣ Five'], 'Tri means three.'],
  ['Shapes', 'How many sides does a square have?', ['4️⃣ Four', '3️⃣ Three', '6️⃣ Six'], 'Squares have four equal sides.'],
  ['Shapes', 'Which one is shaped like a circle?', ['🍪 Cookie', '📐 Ruler', '📦 Box'], 'Wheels, plates and coins are circles too.'],
  ['Shapes', 'Which shape has no corners?', ['⚪ Circle', '⬛ Square', '🔺 Triangle'], 'A circle is round all the way.'],
  ['Shapes', 'Which one is shaped like a triangle?', ['🍕 Pizza slice', '⚽ Ball', '🍩 Doughnut'], 'A slice of pizza is shaped like a triangle.'],
  ['Sizes', 'Which animal is the biggest?', ['🐘 Elephant', '🐭 Mouse', '🐸 Frog'], 'African elephants are the biggest animals on land.'],
  ['Sizes', 'Which animal is the smallest?', ['🐜 Ant', '🐄 Cow', '🦒 Giraffe'], 'Ants can carry things much heavier than themselves.'],
  ['Sizes', 'Which animal is the tallest?', ['🦒 Giraffe', '🐕 Dog', '🐇 Rabbit'], 'Giraffes are the tallest animals in the world.'],
  ['Patterns', 'What comes next? 🔴 🔵 🔴 🔵 …', ['🔴 Red', '🔵 Blue', '🟢 Green'], 'Patterns repeat again and again.'],
  ['Patterns', 'What comes next? ⭐ ⭐ ❤️ ⭐ ⭐ …', ['❤️ Heart', '⭐ Star', '⚪ Circle'], 'This pattern goes star, star, heart.'],
]

const animals: Row[] = [
  ['Animal sounds', 'Which animal says "moo"?', ['🐄 Cow', '🐑 Sheep', '🐷 Pig'], 'Cows give us milk.'],
  ['Animal sounds', 'Which animal says "baa"?', ['🐑 Sheep', '🐄 Cow', '🐶 Dog'], 'Sheep give us wool to make jumpers.'],
  ['Animal sounds', 'Which animal says "oink"?', ['🐷 Pig', '🐱 Cat', '🦆 Duck'], 'Pigs roll in mud to keep cool.'],
  ['Animal sounds', 'Which animal says "woof"?', ['🐶 Dog', '🐄 Cow', '🐴 Horse'], 'Dogs have a super sense of smell.'],
  ['Animal sounds', 'Which animal says "meow"?', ['🐱 Cat', '🐶 Dog', '🐑 Sheep'], 'Cats purr when they are happy.'],
  ['Animal sounds', 'Which animal says "quack"?', ['🦆 Duck', '🐸 Frog', '🐮 Cow'], 'Ducks have waterproof feathers.'],
  ['Animal sounds', 'Which animal says "neigh"?', ['🐴 Horse', '🐷 Pig', '🐔 Hen'], 'A baby horse is called a foal.'],
  ['Animal sounds', 'Which animal says "ribbit"?', ['🐸 Frog', '🐱 Cat', '🐑 Sheep'], 'Frogs start life as tadpoles.'],
  ['Animal sounds', 'Which animal goes "roar"?', ['🦁 Lion', '🐭 Mouse', '🐰 Rabbit'], 'A lion\'s roar can be heard far away.'],
  ['Animal sounds', 'Which animal says "cluck"?', ['🐔 Hen', '🐶 Dog', '🐴 Horse'], 'Hens lay eggs.'],
  ['Animal homes', 'Where does a fish live?', ['🌊 Water', '🌳 Tree', '🏜️ Desert'], 'Fish breathe underwater using gills.'],
  ['Animal homes', 'Where does a bird build its nest?', ['🌳 In a tree', '🌊 In the sea', '🏠 In a fridge'], 'Birds lay eggs in their nests.'],
  ['Animal homes', 'Which animal lives on a farm?', ['🐄 Cow', '🦈 Shark', '🐧 Penguin'], 'Farms have cows, sheep, pigs and hens.'],
  ['Animal homes', 'Which animal lives in the sea?', ['🐙 Octopus', '🐄 Cow', '🐿️ Squirrel'], 'An octopus has eight arms.'],
  ['Animal homes', 'Which animal lives somewhere icy and cold?', ['🐧 Penguin', '🐫 Camel', '🦁 Lion'], 'Penguins can swim but cannot fly.'],
  ['Animal homes', 'Which animal lives in a hot, sandy desert?', ['🐫 Camel', '🐧 Penguin', '🐳 Whale'], 'Camels can go a long time without drinking.'],
  ['Animal homes', 'Where do bees live?', ['🐝 In a hive', '🌊 In the sea', '🚗 In a car'], 'Bees make honey in their hive.'],
  ['Baby animals', 'What is a baby cat called?', ['🐱 Kitten', '🐶 Puppy', '🐣 Chick'], 'Kittens are born with their eyes closed.'],
  ['Baby animals', 'What is a baby dog called?', ['🐶 Puppy', '🐱 Kitten', '🐑 Lamb'], 'Puppies love to play.'],
  ['Baby animals', 'What is a baby sheep called?', ['🐑 Lamb', '🐄 Calf', '🐣 Chick'], 'Lambs are often born in spring.'],
  ['Baby animals', 'What comes out of a hen\'s egg?', ['🐣 Chick', '🐟 Fish', '🐸 Frog'], 'Chicks are fluffy and yellow.'],
  ['Baby animals', 'A tadpole grows into a…', ['🐸 Frog', '🐟 Fish', '🦆 Duck'], 'Tadpoles grow legs and lose their tails.'],
  ['Baby animals', 'A caterpillar grows into a…', ['🦋 Butterfly', '🐝 Bee', '🐞 Ladybird'], 'Caterpillars make a chrysalis before becoming butterflies.'],
  ['Animal bodies', 'Which animal has a very long neck?', ['🦒 Giraffe', '🐷 Pig', '🐸 Frog'], 'A giraffe\'s neck has the same number of bones as yours — seven!'],
  ['Animal bodies', 'Which animal has a trunk?', ['🐘 Elephant', '🦓 Zebra', '🐻 Bear'], 'Elephants use their trunks to drink and pick things up.'],
  ['Animal bodies', 'Which animal has black and white stripes?', ['🦓 Zebra', '🦁 Lion', '🐘 Elephant'], 'Every zebra has its own stripe pattern.'],
  ['Animal bodies', 'Which animal can fly?', ['🦅 Eagle', '🐶 Dog', '🐢 Tortoise'], 'Eagles have amazing eyesight.'],
  ['Animal bodies', 'Which animal carries its home on its back?', ['🐌 Snail', '🐕 Dog', '🐎 Horse'], 'A snail\'s shell grows with it.'],
  ['Animal bodies', 'Which animal hops?', ['🐰 Rabbit', '🐍 Snake', '🐟 Fish'], 'Kangaroos and frogs hop too.'],
  ['Animal bodies', 'Which animal has no legs?', ['🐍 Snake', '🐕 Dog', '🐈 Cat'], 'Snakes slide along on their tummies.'],
]

// Counting: "How many?" with pictures.
const COUNT_ITEMS = ['🍎', '⭐', '🐟', '🎈', '🐞', '🌸', '🚗', '🍪', '🦆', '⚽']
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const counting: Row[] = []
for (let n = 1; n <= 10; n++) {
  for (const item of [COUNT_ITEMS[n - 1], COUNT_ITEMS[(n + 4) % COUNT_ITEMS.length]]) {
    const wrong1 = n === 1 ? 3 : n - 1
    const wrong2 = n === 10 ? 8 : n + 1
    counting.push([
      'How many?',
      `How many can you count?`,
      [`${n} ${NUMBER_WORDS[n]}`, `${wrong1} ${NUMBER_WORDS[wrong1]}`, `${wrong2} ${NUMBER_WORDS[wrong2]}`],
      `You counted ${NUMBER_WORDS[n]}! Great counting.`,
      { picture: item.repeat(n) },
    ])
  }
}
counting.push(
  ['More or less', 'Which group has more?', ['🍎🍎🍎🍎', '🍎🍎', '🍎'], 'Four is more than two.'],
  ['More or less', 'Which number comes after 3?', ['4️⃣ Four', '2️⃣ Two', '5️⃣ Five'], '1, 2, 3, 4!'],
  ['More or less', 'Which number comes before 5?', ['4️⃣ Four', '6️⃣ Six', '3️⃣ Three'], '…3, 4, 5.'],
  ['Adding', 'One apple and one more apple makes…', ['2️⃣ Two', '3️⃣ Three', '1️⃣ One'], '1 + 1 = 2', { picture: '🍎 + 🍎' }],
  ['Adding', 'Two stars and one more star makes…', ['3️⃣ Three', '2️⃣ Two', '4️⃣ Four'], '2 + 1 = 3', { picture: '⭐⭐ + ⭐' }],
)

const letters: Row[] = [
  ['First sounds', 'Which picture starts with "a"?', ['🍎 Apple', '🐶 Dog', '☀️ Sun'], 'A is for apple.'],
  ['First sounds', 'Which picture starts with "b"?', ['🎈 Balloon', '🐱 Cat', '🐟 Fish'], 'B is for balloon.'],
  ['First sounds', 'Which picture starts with "c"?', ['🐱 Cat', '🐶 Dog', '🍎 Apple'], 'C is for cat.'],
  ['First sounds', 'Which picture starts with "d"?', ['🐶 Dog', '🐟 Fish', '🌞 Sun'], 'D is for dog.'],
  ['First sounds', 'Which picture starts with "e"?', ['🥚 Egg', '🐒 Monkey', '🚗 Car'], 'E is for egg.'],
  ['First sounds', 'Which picture starts with "f"?', ['🐟 Fish', '🐄 Cow', '🎈 Balloon'], 'F is for fish.'],
  ['First sounds', 'Which picture starts with "g"?', ['🐐 Goat', '🐱 Cat', '🍌 Banana'], 'G is for goat.'],
  ['First sounds', 'Which picture starts with "h"?', ['🎩 Hat', '🐶 Dog', '⭐ Star'], 'H is for hat.'],
  ['First sounds', 'Which picture starts with "m"?', ['🐒 Monkey', '🐷 Pig', '🐟 Fish'], 'M is for monkey.'],
  ['First sounds', 'Which picture starts with "p"?', ['🐷 Pig', '🐸 Frog', '🦆 Duck'], 'P is for pig.'],
  ['First sounds', 'Which picture starts with "s"?', ['☀️ Sun', '🚗 Car', '🍎 Apple'], 'S is for sun.'],
  ['First sounds', 'Which picture starts with "t"?', ['🐢 Turtle', '🐷 Pig', '🐝 Bee'], 'T is for turtle.'],
  ['First sounds', 'Which picture starts with "r"?', ['🐰 Rabbit', '🐱 Cat', '🦆 Duck'], 'R is for rabbit.'],
  ['First sounds', 'Which picture starts with "l"?', ['🦁 Lion', '🐟 Fish', '🐮 Cow'], 'L is for lion.'],
  ['First sounds', 'Which picture starts with "z"?', ['🦓 Zebra', '🐘 Elephant', '🐒 Monkey'], 'Z is for zebra.'],
  ['First sounds', 'Which picture starts with "k"?', ['🪁 Kite', '🎈 Balloon', '⚽ Ball'], 'K is for kite.'],
  ['First sounds', 'Which picture starts with "w"?', ['🍉 Watermelon', '🍌 Banana', '🍎 Apple'], 'W is for watermelon.'],
  ['Rhymes', 'Which word rhymes with "cat"?', ['🎩 Hat', '🐶 Dog', '🐟 Fish'], 'Cat and hat both end in "at".'],
  ['Rhymes', 'Which word rhymes with "dog"?', ['🐸 Frog', '🐱 Cat', '🐄 Cow'], 'Dog and frog both end in "og".'],
  ['Rhymes', 'Which word rhymes with "bee"?', ['🌳 Tree', '🐟 Fish', '🚗 Car'], 'Bee and tree both end with an "ee" sound.'],
  ['Rhymes', 'Which word rhymes with "star"?', ['🚗 Car', '🌙 Moon', '☀️ Sun'], 'Star and car both end in "ar".'],
  ['Rhymes', 'Which word rhymes with "goat"?', ['⛵ Boat', '🐄 Cow', '🐑 Sheep'], 'Goat and boat both end in "oat".'],
  ['Letters', 'Which is the letter "a"?', ['A', 'B', 'C'], 'A is the first letter of the alphabet.'],
  ['Letters', 'Which is the letter "s"?', ['S', 'T', 'O'], 'S looks like a snake — sss!'],
  ['Letters', 'Which is the letter "m"?', ['M', 'N', 'W'], 'M has two humps like a mountain.'],
]

const myWorld: Row[] = [
  ['Weather', 'What do we need when it rains?', ['☂️ Umbrella', '🕶️ Sunglasses', '🩳 Shorts'], 'Rain helps plants grow.'],
  ['Weather', 'What falls from the sky when it is very cold?', ['❄️ Snow', '🍎 Apples', '🎈 Balloons'], 'Every snowflake has six sides.'],
  ['Weather', 'What do we see in the sky in the daytime?', ['☀️ Sun', '🌙 Moon and lots of stars', '🦉 Owls'], 'The sun gives us light and warmth.'],
  ['Weather', 'What do we see in the sky at night?', ['🌙 Moon', '☀️ Bright sun', '🌈 Rainbow'], 'The moon looks different shapes during the month.'],
  ['Weather', 'What might we see when the sun shines during rain?', ['🌈 Rainbow', '⛄ Snowman', '🌪️ Tornado'], 'A rainbow has seven colours.'],
  ['My body', 'What do we see with?', ['👀 Eyes', '👂 Ears', '👃 Nose'], 'Blinking keeps your eyes clean.'],
  ['My body', 'What do we hear with?', ['👂 Ears', '👀 Eyes', '🦶 Feet'], 'Ears help us balance too.'],
  ['My body', 'What do we smell with?', ['👃 Nose', '👂 Ears', '✋ Hands'], 'Your nose can smell lots of different smells.'],
  ['My body', 'What do we taste with?', ['👅 Tongue', '👀 Eyes', '🦶 Feet'], 'Your tongue can taste sweet, salty, sour and bitter.'],
  ['My body', 'How many fingers are on one hand?', ['5️⃣ Five', '3️⃣ Three', '10 Ten'], 'Five fingers on each hand, ten altogether.'],
  ['Healthy me', 'Which food is healthy?', ['🍎 Apple', '🍭 Lollipop', '🍩 Doughnut'], 'Fruit and vegetables help you grow strong.'],
  ['Healthy me', 'What should we do before we eat?', ['🧼 Wash our hands', '🛏️ Go to bed', '👟 Put on shoes'], 'Washing hands gets rid of germs.'],
  ['Healthy me', 'What do we use to brush our teeth?', ['🪥 Toothbrush', '🥄 Spoon', '🖍️ Crayon'], 'Brush your teeth twice a day.'],
  ['Home', 'Where do we sleep?', ['🛏️ Bed', '🛁 Bath', '🚪 Door'], 'Sleep helps your body grow.'],
  ['Home', 'Where do we keep food cold?', ['🧊 Fridge', '🛏️ Bed', '📚 Bookshelf'], 'A fridge keeps milk fresh.'],
  ['Getting about', 'Which one flies in the sky?', ['✈️ Aeroplane', '🚗 Car', '🚂 Train'], 'Aeroplanes fly high above the clouds.'],
  ['Getting about', 'Which one goes on water?', ['⛵ Boat', '🚌 Bus', '🚲 Bicycle'], 'Boats float on water.'],
  ['Getting about', 'Which one goes on rails?', ['🚂 Train', '🚲 Bicycle', '⛵ Boat'], 'Trains run on metal tracks called rails.'],
  ['People who help us', 'Who puts out fires?', ['🧑‍🚒 Firefighter', '🧑‍🍳 Chef', '🧑‍🌾 Farmer'], 'Firefighters wear special helmets.'],
  ['People who help us', 'Who helps us when we are poorly?', ['🧑‍⚕️ Doctor', '🧑‍🚀 Astronaut', '🧑‍🎤 Singer'], 'Doctors and nurses help us get better.'],
  ['People who help us', 'Who grows food on a farm?', ['🧑‍🌾 Farmer', '👮 Police officer', '🧑‍✈️ Pilot'], 'Farmers grow crops and look after animals.'],
  ['Seasons', 'In which season do leaves fall from trees?', ['🍂 Autumn', '🌸 Spring', '☀️ Summer'], 'Leaves turn red, orange and brown in autumn.'],
  ['Seasons', 'In which season is it usually coldest?', ['❄️ Winter', '☀️ Summer', '🌸 Spring'], 'Some animals sleep all winter.'],
]

const festivals: Row[] = [
  ['Christmas', 'What do people decorate at Christmas?', ['🎄 Christmas tree', '🌵 Cactus', '🌻 Sunflower'], 'People hang baubles and lights on Christmas trees.', { festival: 'christmas' }],
  ['Christmas', 'Who brings presents in Christmas stories?', ['🎅 Father Christmas', '🧚 Tooth fairy', '🐰 Easter bunny'], 'He is also called Santa Claus.', { festival: 'christmas' }],
  ['Easter', 'What do people hunt for at Easter?', ['🥚 Eggs', '🎃 Pumpkins', '🎄 Trees'], 'Eggs are a sign of new life in spring.', { festival: 'easter' }],
  ['Diwali', 'Diwali is the festival of…', ['🪔 Lights', '❄️ Snow', '🥞 Pancakes'], 'People light small lamps called diyas.', { festival: 'diwali' }],
  ['Diwali', 'What are the small lamps lit at Diwali called?', ['🪔 Diyas', '🎈 Balloons', '🧦 Stockings'], 'Diyas are often made of clay.', { festival: 'diwali' }],
  ['Eid', 'At Eid, people look for the new…', ['🌙 Moon', '☀️ Sun', '🌈 Rainbow'], 'Eid begins when the new moon is seen.', { festival: 'eid' }],
  ['Chinese New Year', 'Which animal dances in a Chinese New Year parade?', ['🐉 Dragon', '🐧 Penguin', '🐄 Cow'], 'Dragon dances are said to bring good luck.', { festival: 'chinese-new-year' }],
  ['Chinese New Year', 'What colour is lucky at Chinese New Year?', ['🟥 Red', '⬛ Black', '🟫 Brown'], 'Red envelopes with money are given as gifts.', { festival: 'chinese-new-year' }],
  ['Bonfire Night', 'What lights up the sky on Bonfire Night?', ['🎆 Fireworks', '🌈 Rainbows', '🎈 Balloons'], 'Always stay well back from fireworks.', { festival: 'bonfire-night', country: 'GB' }],
  ['Pancake Day', 'What do people eat on Pancake Day?', ['🥞 Pancakes', '🍕 Pizza', '🥕 Carrots'], 'Some people race while flipping pancakes!', { festival: 'pancake-day' }],
  ['Hanukkah', 'How many candles are on a Hanukkah menorah?', ['9️⃣ Nine', '2️⃣ Two', '5️⃣ Five'], 'Eight candles plus a helper candle.', { festival: 'hanukkah' }],
  ['Holi', 'At Holi, people throw coloured…', ['🎨 Powder', '❄️ Snowballs', '🍎 Apples'], 'Holi is the Hindu festival of colours.', { festival: 'holi' }],
  ['Birthdays', 'What do we put on a birthday cake?', ['🕯️ Candles', '🧦 Socks', '🔑 Keys'], 'We blow out the candles and make a wish.'],
  ['Harvest', 'At Harvest Festival, people give thanks for…', ['🍎 Food', '🧸 Toys', '📺 TV'], 'Many schools collect food for people who need it.', { festival: 'harvest' }],
  ['Christmas', 'What do people hang up for Father Christmas to fill?', ['🧦 Stockings', '☂️ Umbrellas', '🎒 School bags'], 'Stockings are big socks for small presents.', { festival: 'christmas' }],
]

export const EARLY_YEARS = [
  ...bank('colours-shapes', 'eyfs', 'EYFS: Mathematics (shape) & Expressive Arts', coloursShapes),
  ...bank('animals', 'eyfs', 'EYFS: Understanding the World', animals),
  ...bank('counting', 'eyfs', 'EYFS: Mathematics (number)', counting),
  ...bank('letters', 'eyfs', 'EYFS: Literacy (phonics)', letters),
  ...bank('my-world', 'eyfs', 'EYFS: Understanding the World / PSED', myWorld),
  ...bank('festivals', 'eyfs', 'EYFS: Understanding the World (people & communities)', festivals),
]
