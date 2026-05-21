import {
  LOWERCASE_CHARS,
  NUMBER_CHARS,
  SYMBOL_CHARS,
  UPPERCASE_CHARS,
} from 'src/constants/random.constant';

function getRandomChar(charSet: string) {
  const randomIndex = Math.floor(Math.random() * charSet.length);
  return charSet[randomIndex];
}

function shuffleString(str: string) {
  // Convert the string into an array of characters
  let arr = str.split('');

  // Use the Fisher-Yates shuffle algorithm to shuffle the array
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Convert the shuffled array back into a string and return it
  return arr.join('');
}

export function GenRandomPassword(length = 10, useSymbol = true) {
  let charSet = UPPERCASE_CHARS + LOWERCASE_CHARS + NUMBER_CHARS;
  if (useSymbol) {
    charSet += SYMBOL_CHARS;
  }

  // Initialize password with one character from each character set
  let rawPassword = '';
  rawPassword += getRandomChar(UPPERCASE_CHARS);
  rawPassword += getRandomChar(LOWERCASE_CHARS);
  rawPassword += getRandomChar(NUMBER_CHARS);
  if (useSymbol) {
    rawPassword += getRandomChar(SYMBOL_CHARS);
  }

  // Fill the rest of the password with random characters
  while (rawPassword.length < length) {
    const randomChar = getRandomChar(charSet);
    if (!rawPassword.includes(randomChar)) {
      rawPassword += randomChar;
    }
  }

  const password = shuffleString(rawPassword);
  return password;
}

export function GenRandomEmail(length = 7, domain = 'yopmail.com') {
  let charSet = LOWERCASE_CHARS;

  let rawEmail = '';
  // Fill the rest of the password with random characters
  while (rawEmail.length < length) {
    const randomChar = getRandomChar(charSet);
    if (!rawEmail.includes(randomChar)) {
      rawEmail += randomChar;
    }
  }

  const email = `${rawEmail}@${domain}`;
  return email;
}

export function GenRandomMobileNumber(length = 9) {
  let charSet = NUMBER_CHARS;

  let rawPhoneNumber = '';
  // Fill the rest of the password with random characters
  while (rawPhoneNumber.length < length) {
    const randomChar = getRandomChar(charSet);
    rawPhoneNumber += randomChar;
  }

  const phoneNumber = `+923${rawPhoneNumber}`;
  return phoneNumber;
}

export function GenRandomString(length = 7) {
  let charSet = LOWERCASE_CHARS;

  let text = '';
  // Fill the rest of the password with random characters
  while (text.length < length) {
    const randomChar = getRandomChar(charSet);
    text += randomChar;
  }

  return text;
}

export function GenRandomInt(length = 5) {
  let charSet = NUMBER_CHARS;

  let rawNum = '';
  // Fill the rest of the password with random characters
  while (rawNum.length < length) {
    const randomChar = getRandomChar(charSet);
    rawNum += randomChar;
  }

  const num = parseInt(rawNum);
  return num;
}

export function GenRandomFloat(length = 5, float = 2) {
  let charSet = NUMBER_CHARS;

  let rawNum = '';
  // Fill the rest of the password with random characters
  while (rawNum.length < length) {
    const randomChar = getRandomChar(charSet);
    rawNum += randomChar;
  }

  rawNum += '.';
  while (rawNum.length < length + float + 1) {
    const randomChar = getRandomChar(charSet);
    rawNum += randomChar;
  }

  const num = parseFloat(rawNum);
  return num;
}
