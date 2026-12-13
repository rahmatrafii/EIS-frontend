const commons = "https://commons.wikimedia.org/wiki/File:";
const cc40 = { label: "CC BY-SA 4.0", href: "https://creativecommons.org/licenses/by-sa/4.0/" };

export const wildlife = {
  elephant: {
    name: "Gajah Asia",
    src: "/images/home/elephant.webp",
    description: "Seekor gajah dewasa dan anaknya berjalan di tepi air.",
    author: "M.S Dulan De Silva",
    source: commons + "Sri_Lankan_elephant_with_young,_Udawalawe_NP.jpg",
    license: cc40,
  },
  lorikeet: {
    name: "Perkici pelangi",
    src: "/images/home/lorikeet.webp",
    description: "Burung berkepala biru dengan dada jingga bertengger di antara bunga.",
    author: "Charles J. Sharp",
    source: commons + "Rainbow_lorikeet_(Trichoglossus_moluccanus_moluccanus)_Sydney.jpg",
    license: cc40,
  },
  panda: {
    name: "Panda merah",
    src: "/images/home/red-panda.webp",
    description: "Bulu jingga, telinga bulat, dan bercak putih di wajah.",
    author: "Mathias Appel",
    source: commons + "Red_panda(Ailurus_fulgens).jpg",
    license: { label: "CC0 1.0", href: "https://creativecommons.org/publicdomain/zero/1.0/" },
  },
  lemur: {
    name: "Lemur ekor cincin",
    src: "/images/home/lemur.webp",
    description: "Wajah putih dengan lingkaran hitam di sekitar mata jingga.",
    author: "Francis C. Franklin",
    source: commons + "Ring_tailed_lemur_portrait.jpg",
    license: { label: "CC BY-SA 3.0", href: "https://creativecommons.org/licenses/by-sa/3.0/" },
  },
  capybara: {
    name: "Kapibara",
    src: "/images/home/capybara.webp",
    description: "Seekor satwa cokelat bermoncong tumpul bersama anak-anaknya di antara tumbuhan air.",
    author: "Clodomiro Esteves Junior",
    source: commons + "Capivara(Hydrochoerus_hydrochaeris).jpg",
    license: cc40,
  },
  flamingo: {
    name: "Flamingo",
    src: "/images/home/flamingo.webp",
    description: "Seekor flamingo membuka sayap merah dan hitamnya di air dangkal.",
    author: "Marc Julien",
    source: commons + "Pink_Flamingo_Displaying_Wings_at_Sunset.jpg",
    license: cc40,
  },
};

export const wildlifeQuiz = [
  {
    animal: wildlife.panda,
    choices: ["Rakun", "Panda merah", "Rubah merah"],
    clue: "Lihat bulu jingga dan bercak putih di wajahnya.",
    fact: "Daun dan pucuk bambu adalah makanan utamanya.",
    factSource: "https://nationalzoo.si.edu/animals/red-panda",
  },
  {
    animal: wildlife.lemur,
    choices: ["Lemur ekor cincin", "Kukang", "Bekantan"],
    clue: "Satwa dari Madagaskar ini punya ekor bergaris hitam dan putih.",
    fact: "Ia mengangkat ekornya agar teman sekelompoknya bisa melihatnya di antara semak.",
    factSource: "https://animals.sandiegozoo.org/animals/lemur",
  },
  {
    animal: wildlife.capybara,
    choices: ["Berang-berang", "Tapir", "Kapibara"],
    clue: "Satwa cokelat ini sering terlihat di dekat air bersama kelompoknya.",
    fact: "Jari kakinya berselaput sebagian, sehingga ia bisa berenang dengan baik.",
    factSource: "https://animals.sandiegozoo.org/animals/capybara",
  },
];
