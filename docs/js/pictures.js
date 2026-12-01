// Pictures to choose from for any activity: emoji by theme, or a photo from the phone.

export const EMOJI = [
  { name: 'Food', icon: '🍽️', list: '🥣 🍳 🥞 🧇 🥐 🍞 🥪 🧀 🍝 🍲 🥘 🍕 🍔 🌭 🍟 🥗 🍚 🍜 🥟 🍎 🍌 🍓 🍉 🍐 🥕 🥒 🥛 🧃 🍵 🍪 🍰 🧁 🍦 🍫 🍬 🍿 🍴' },
  { name: 'Home', icon: '🛁', list: '😴 💤 🛏️ 🛁 🚿 🪥 🧼 🧻 🚽 👕 👖 👗 🧦 👟 🥾 🧥 🧤 🧣 🧢 🧹 🧺 🪴 💊 🩹 🌡️ 📖 📚 🧸 🌙 ☀️ ⏰ 🏠 🛋️ 📺 💡' },
  { name: 'Play', icon: '⚽', list: '⚽ 🏀 🏐 🏈 🎾 🏓 🏸 🥅 🏊 🚴 🛹 🛼 ⛸️ ⛷️ 🎿 🛷 🤸 🧘 🥋 🤾 🏃 🧗 🎳 🪁 🎈 🧩 🎲 🧱 🪀 🖍️ 🎨 ✂️ 🎮 🎵 🎹 🥁 🎸 🎻 🎺 🎤 💃 🩰' },
  { name: 'Places', icon: '🏫', list: '🏫 🏠 🏡 🏢 🏥 🏪 🛒 🏞️ 🏖️ ⛱️ 🏝️ ⛺ 🏕️ 🌳 🎪 🎡 🎢 🎠 🏛️ ⛪ 🏟️ 🎭 🎬 🖼️ 🦒 🐠 🏰 ⛲ 🌉 🏔️ 💈 🦷' },
  { name: 'Travel', icon: '🚗', list: '🚗 🚙 🚌 🚕 🚓 🚑 🚒 🚜 🚂 🚆 🚋 🚇 ✈️ 🚁 🚢 ⛵ 🚤 🚲 🛴 🚀 🧳 🗺️ 🎒 ⛽' },
  { name: 'Party', icon: '🎂', list: '🎂 🎁 🎉 🎊 🎈 🥳 🎄 🎅 🤶 ⭐ 🌟 ✨ 🕯️ 🎆 🎇 🥚 🐣 🐰 🎃 👻 💐 🌹 💝 ❤️ 👑 🏆 🥇 🎀 🪅 🇱🇹' },
  { name: 'Nature', icon: '🌷', list: '☀️ 🌤️ ⛅ 🌧️ ⛈️ ❄️ ⛄ 🌈 💧 🌊 🔥 🌸 🌷 🌻 🌼 🍀 🌱 🌲 🌳 🍂 🍁 🍄 🐚 🌙 ⭐ 🌍' },
  { name: 'People', icon: '👪', list: '👶 👧 👦 🧒 👩 👨 👵 👴 👪 👫 🧑‍🏫 👩‍⚕️ 🧑‍⚕️ 🧑‍🍳 👮 🧑‍🚒 💂 🧚 🦸 🧙 🤴 👸 🤗 😊 😀 🥰 😎 🤩' },
  { name: 'Animals', icon: '🐶', list: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🐴 🦄 🐝 🦋 🐞 🐢 🐍 🦖 🦕 🐙 🐳 🐬 🐟 🦀 🐘 🦒 🦓 🐿️ 🦔' },
].map((g) => ({ ...g, list: g.list.split(' ') }));

// Lithuanian words that often come up, offered while typing.
export const WORDS = ['PUSRYČIAI', 'PIETŪS', 'PAVAKARIAI', 'VAKARIENĖ', 'UŽKANDIS', 'MIEGAS', 'POGULIS',
  'DARŽELIS', 'MOKYKLA', 'BŪRELIS', 'VONIA', 'DUŠAS', 'DANTUKAI', 'RENGIAMĖS', 'TVARKOMĖS', 'PASAKA',
  'ŽAIDIMAI', 'LAUKAS', 'PASIVAIKŠČIOJIMAS', 'PARKAS', 'ŽAIDIMŲ AIKŠTELĖ', 'BASEINAS', 'FUTBOLAS',
  'KREPŠINIS', 'PLAUKIMAS', 'ŠOKIAI', 'GIMNASTIKA', 'DVIRATIS', 'PIEŠIMAS', 'MUZIKA', 'DAINAVIMAS',
  'TEATRAS', 'KINAS', 'MUZIEJUS', 'ZOOLOGIJOS SODAS', 'KONCERTAS', 'BIBLIOTEKA', 'MOČIUTĖ', 'SENELIS',
  'SVEČIAI', 'DRAUGAI', 'GIMTADIENIS', 'ŠVENTĖ', 'ATOSTOGOS', 'KELIONĖ', 'JŪRA', 'KAIMAS', 'SODYBA',
  'GYDYTOJAS', 'DANTISTAS', 'KIRPYKLA', 'PARDUOTUVĖ', 'ANIMACIJA', 'TELEVIZORIUS', 'MAMA', 'TĖTIS',
  'BAŽNYČIA', 'LĖKTUVAS', 'TRAUKINYS', 'AUTOBUSAS', 'MAŠINA'];

// A photo from the phone, cropped square and made small: it is saved on the phone with everything else.
export async function shrinkPhoto(file, size = 160) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.getContext('2d').drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}
