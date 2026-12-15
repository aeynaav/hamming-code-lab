function encodeData() {
    const data = document.getElementById("dataInput").value;

    if (!/^[01]{4}$/.test(data)) {
        document.getElementById("encodedResult").innerText =
            "Please enter exactly 4 binary digits!";
        return;
    }

    const d = data.split("").map(Number);

    const p1 = d[0] ^ d[1] ^ d[3];
    const p2 = d[0] ^ d[2] ^ d[3];
    const p4 = d[1] ^ d[2] ^ d[3];

    const code = [
        p1, p2, d[0], p4, d[1], d[2], d[3]
    ].join("");

    document.getElementById("encodedResult").innerText =
        "Encoded Hamming Code: " + code;
}

function detectError() {
    const input = document.getElementById("errorInput").value;

    if (!/^[01]{7}$/.test(input)) {
        document.getElementById("errorResult").innerText =
            "Please enter exactly 7 binary digits!";
        return;
    }

    const b = input.split("").map(Number);

    const s1 = b[0] ^ b[2] ^ b[4] ^ b[6];
    const s2 = b[1] ^ b[2] ^ b[5] ^ b[6];
    const s4 = b[3] ^ b[4] ^ b[5] ^ b[6];

    const errorPosition = s1 + (s2 * 2) + (s4 * 4);

    if (errorPosition === 0) {
        document.getElementById("errorResult").innerText =
            "No error detected! Code is valid.";
    } else {
        b[errorPosition - 1] = b[errorPosition - 1] ^ 1;

        document.getElementById("errorResult").innerText =
            "Error detected at position " + errorPosition +
            ". Corrected code: " + b.join("");
    }
}