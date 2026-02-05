// Predefined word list for random word selection
// In production, this could be loaded from a database or external API
const WORD_CATEGORIES = {
  animals: [
    'elephant', 'giraffe', 'penguin', 'dolphin', 'kangaroo',
    'butterfly', 'octopus', 'cheetah', 'rhinoceros', 'flamingo'
  ],
  countries: [
    'brazil', 'canada', 'france', 'japan', 'australia',
    'mexico', 'egypt', 'india', 'spain', 'norway'
  ],
  technology: [
    'computer', 'internet', 'software', 'database', 'algorithm',
    'javascript', 'programming', 'network', 'security', 'blockchain'
  ],
  general: [
    'adventure', 'beautiful', 'challenge', 'discovery', 'education',
    'friendship', 'happiness', 'imagination', 'knowledge', 'wonderful'
  ]
};

function getRandomWord(category = null) {
  let wordList;
  
  if (category && WORD_CATEGORIES[category]) {
    wordList = WORD_CATEGORIES[category];
  } else {
    // Select from all categories
    wordList = Object.values(WORD_CATEGORIES).flat();
  }
  
  const randomIndex = Math.floor(Math.random() * wordList.length);
  return wordList[randomIndex].toUpperCase();
}

function getAllCategories() {
  return Object.keys(WORD_CATEGORIES);
}

module.exports = {
  WORD_CATEGORIES,
  getRandomWord,
  getAllCategories
};
