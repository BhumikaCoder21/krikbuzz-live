const MALABAR = {
  name: "Malabar Tides",
  players: [
    "Aarav Menon",
    "Kabir Pillai",
    "Rohan Varier",
    "Nikhil Kurup",
    "Dev Thampi",
    "Ishan Warrier",
    "Joel Mathen",
    "Faiz Rahman",
    "Vivek Panicker",
    "Tarun Das",
    "Samir Koya",
  ],
};

const DECCAN = {
  name: "Deccan Comets",
  players: [
    "Aditya Reddy",
    "Yash Kulkarni",
    "Omkar Rao",
    "Pranav Deshmukh",
    "Zaid Qureshi",
    "Harsh Patwardhan",
    "Kiran Goud",
    "Manav Joshi",
    "Rehan Shaikh",
    "Tejas Naidu",
    "Lakshay Rathod",
  ],
};

export function teamsForRun(run) {
  return run % 2 === 1 ? [MALABAR, DECCAN] : [DECCAN, MALABAR];
}
