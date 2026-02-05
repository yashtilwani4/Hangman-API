#!/usr/bin/env node

/**
 * Setup Verification Script
 * Verifies that the HangOut & Hangman backend is properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying HangOut & Hangman Backend Setup...\n');

let errors = 0;
let warnings = 0;

// Check Node.js version
console.log('📦 Checking Node.js version...');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));

if (majorVersion < 14) {
  console.error('❌ Node.js version 14 or higher required. Current:', nodeVersion);
  errors++;
} else {
  console.log('✅ Node.js version:', nodeVersion);
}

// Check required files
console.log('\n📁 Checking required files...');
const requiredFiles = [
  'package.json',
  'src/server.js',
  'src/config/constants.js',
  'src/config/words.js',
  'src/middleware/auth.js',
  'src/routes/auth.js',
  'src/routes/rooms.js',
  'src/services/AuthService.js',
  'src/services/GameLogic.js',
  'src/services/RoomManager.js',
  'src/sockets/gameHandlers.js',
  'src/utils/validation.js',
  '.env.example'
];

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.error(`❌ Missing: ${file}`);
    errors++;
  }
});

// Check documentation files
console.log('\n📚 Checking documentation...');
const docFiles = [
  'README.md',
  'API_DOCUMENTATION.md',
  'ARCHITECTURE.md',
  'DEPLOYMENT.md',
  'QUICKSTART.md',
  'PROJECT_SUMMARY.md',
  'FEATURES.md'
];

docFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.error(`❌ Missing: ${file}`);
    errors++;
  }
});

// Check example files
console.log('\n🧪 Checking examples...');
const exampleFiles = [
  'examples/client-example.js',
  'examples/postman-collection.json',
  'examples/websocket-test.html'
];

exampleFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.error(`❌ Missing: ${file}`);
    errors++;
  }
});

// Check package.json
console.log('\n📦 Checking package.json...');
try {
  const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  
  const requiredDeps = [
    'express',
    'socket.io',
    'bcrypt',
    'uuid',
    'cors',
    'dotenv'
  ];
  
  requiredDeps.forEach(dep => {
    if (packageJson.dependencies && packageJson.dependencies[dep]) {
      console.log(`✅ ${dep}`);
    } else {
      console.error(`❌ Missing dependency: ${dep}`);
      errors++;
    }
  });
} catch (error) {
  console.error('❌ Error reading package.json:', error.message);
  errors++;
}

// Check .env file
console.log('\n⚙️  Checking environment configuration...');
if (fs.existsSync('.env')) {
  console.log('✅ .env file exists');
  
  const envContent = fs.readFileSync('.env', 'utf8');
  const requiredVars = ['PORT', 'SESSION_SECRET'];
  
  requiredVars.forEach(varName => {
    if (envContent.includes(varName)) {
      console.log(`✅ ${varName} configured`);
    } else {
      console.warn(`⚠️  ${varName} not found in .env`);
      warnings++;
    }
  });
} else {
  console.warn('⚠️  .env file not found (using defaults)');
  console.log('💡 Run: cp .env.example .env');
  warnings++;
}

// Check node_modules
console.log('\n📚 Checking dependencies...');
if (fs.existsSync('node_modules')) {
  console.log('✅ node_modules directory exists');
  
  // Check if key modules are installed
  const keyModules = ['express', 'socket.io', 'bcrypt'];
  keyModules.forEach(mod => {
    if (fs.existsSync(path.join('node_modules', mod))) {
      console.log(`✅ ${mod} installed`);
    } else {
      console.error(`❌ ${mod} not installed`);
      errors++;
    }
  });
} else {
  console.error('❌ node_modules not found');
  console.log('💡 Run: npm install');
  errors++;
}

// Check folder structure
console.log('\n📂 Checking folder structure...');
const requiredDirs = [
  'src',
  'src/config',
  'src/middleware',
  'src/routes',
  'src/services',
  'src/sockets',
  'src/utils',
  'examples',
  'tests'
];

requiredDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    console.log(`✅ ${dir}/`);
  } else {
    console.error(`❌ Missing directory: ${dir}/`);
    errors++;
  }
});

// Summary
console.log('\n' + '='.repeat(50));
console.log('📊 Verification Summary');
console.log('='.repeat(50));

if (errors === 0 && warnings === 0) {
  console.log('✅ All checks passed! Setup is complete.');
  console.log('\n🚀 Ready to start the server:');
  console.log('   npm start');
  console.log('\n📖 Read the documentation:');
  console.log('   - README.md for overview');
  console.log('   - QUICKSTART.md for 5-minute setup');
  console.log('   - API_DOCUMENTATION.md for API details');
  process.exit(0);
} else {
  if (errors > 0) {
    console.error(`\n❌ ${errors} error(s) found`);
  }
  if (warnings > 0) {
    console.warn(`⚠️  ${warnings} warning(s) found`);
  }
  
  console.log('\n🔧 Fix the issues above and run this script again.');
  
  if (errors > 0) {
    console.log('\n💡 Common fixes:');
    console.log('   - Run: npm install');
    console.log('   - Run: cp .env.example .env');
    console.log('   - Ensure all files are properly extracted');
  }
  
  process.exit(1);
}
