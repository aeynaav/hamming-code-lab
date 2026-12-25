/* Shared Hamming code helpers used by the encoder and detector. */
function isPowerOfTwo(position) {
  return position > 0 && (position & (position - 1)) === 0;
}

function parityBitCount(dataLength) {
  let r = 0;
  while (Math.pow(2, r) < dataLength + r + 1) r++;
  return r;
}

function codeLength(dataLength) {
  return dataLength + parityBitCount(dataLength);
}

function positionsForParity(parityPosition) {
  const positions = [];
  for (let position = 1; position <= 31; position++) {
    if ((position & parityPosition) !== 0) positions.push(position);
  }
  return positions;
}

function encodeHamming(data, oddParity = false) {
  if (!/^[01]+$/.test(data)) throw new Error("Data must contain only 0 and 1.");

  const r = parityBitCount(data.length);
  const total = data.length + r;
  const code = new Array(total + 1).fill("0");
  let dataIndex = 0;

  for (let position = 1; position <= total; position++) {
    if (!isPowerOfTwo(position)) code[position] = data[dataIndex++];
  }

  const parityPositions = [];
  for (let position = 1; position <= r; position++) {
    parityPositions.push(Math.pow(2, position - 1));
  }

  for (const parityPosition of parityPositions) {
    let ones = 0;
    for (let position = 1; position <= total; position++) {
      if ((position & parityPosition) !== 0 && position !== parityPosition) {
        if (code[position] === "1") ones++;
      }
    }

    if (oddParity) {
      code[parityPosition] = (ones % 2 === 0) ? "1" : "0";
    } else {
      code[parityPosition] = (ones % 2 === 1) ? "1" : "0";
    }
  }

  return {
    code: code.slice(1).join(""),
    parityPositions,
    r,
    total,
    oddParity
  };
}

function syndromeForCode(code, oddParity = false) {
  let syndrome = 0;
  const checks = [];
  let parityCount = 0;

  while (Math.pow(2, parityCount) <= code.length) {
    const parityPosition = Math.pow(2, parityCount);
    let ones = 0;
    for (let position = 1; position <= code.length; position++) {
      if ((position & parityPosition) !== 0 && code[position - 1] === "1") ones++;
    }

    const failed = oddParity ? (ones % 2 === 0) : (ones % 2 === 1);
    checks.push({ parityPosition, ones, failed });
    if (failed) syndrome += parityPosition;
    parityCount++;
  }
  return { syndrome, checks };
}

window.Hamming = {
  isPowerOfTwo,
  parityBitCount,
  codeLength,
  positionsForParity,
  encodeHamming,
  syndromeForCode
};
