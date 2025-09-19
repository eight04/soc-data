import * as fs from "node:fs/promises";
import * as cheerio from "cheerio";

const items = [];
await buildIndex(items);
await buildDetails(items);
buildPack(items);

await fs.writeFile("items.json", JSON.stringify(items, null, 2));

async function buildIndex(items) {
  const r = await fetch("https://wiki.biligame.com/swordofconvallaria/%E8%A3%9D%E5%82%99%E5%9C%96%E9%91%91");
  const text = await r.text();

  const $ = cheerio.load(text);
  for (const tr of $("tbody > tr")) {
    const tds = $(tr).find("td");

    const name = $(tds[1]).text().trim();
    if (!name) {
      continue;
    };
    const icon = $(tds[0]).find("img").attr("src");
    const rarity = $(tds[2]).text().trim();
    const type = $(tds[3]).text().trim();
    const link = $(tds[1]).find("a").attr("href");
    items.push({ name, icon, rarity, type, link });
  }
}

async function buildDetails(items) {
  for (const item of items) {
    const url = "https://wiki.biligame.com" + item.link;
    item.link = url;
    console.log(url);
    const r = await fetch(url);
    const text = await r.text();
    const $ = cheerio.load(text);
    const intro = getText($, $(".equip-info-intro td"));
    item.intro = intro;
    const rows = $(".equip-info-lv tr");
    for (const row of rows) {
      const tds = $(row).find("td");
      if (!tds.length) continue;
      const level = $(tds[0]).text().trim();
      const desc = getText($, $(tds[1]));
      item[`skill${level}`] = desc;
    }
  }
}

function getText($, node) {
  return $(node).find("br").replaceWith("\n").end().text().trim().replace(/\n+/g, "\n").replace(/[ \t]+/g, " ");
}

function buildPack(items) {
  const packs = {
    "戰意": ["千軍破陣槍", "血晶石護身符", "守護正義之盾"],
    "光影": ["長夜流光", "黯魘傀儡", "詭詐之影"],
    "生息": ["生機眷戀", "囚籠面具", "「烤肉」充氣錘"],
    "寂夜": ["曙月(武器)", "混夢凝濁", "晨曦(劍)"],
    "秘味": ["劍息準玦", "魔力長柄勺", "原野調味瓶"],
    "誓言": ["大錘「龍抬頭!」", "鳴心輝晶", "鮮血咒鎧「法夫納」"],
    "庇護": ["破淨萬惡之光", "血色幽翎", "超重裝強襲巨刃"],
    "炙焰": ["星隕焚空", "權弈之鋒", "黑炎劫斧「蘇爾特」"],
    "承志": ["誓衛新生", "承鋒破陣槍", "焚罪雙裁"],
    "解放": ["遺齒哀歌", "不朽熾炎", "騎槍「奮勇當先」"]
  }
  const name2pack = new Map;
  for (const pack in packs) {
    for (const itemName of packs[pack]) {
      name2pack.set(itemName, pack);
    }
  }

  for (const item of items) {
    item.pack = name2pack.get(item.name) || "";
    name2pack.delete(item.name);
  }

  if (name2pack.size) {
    console.warn("Missing items:", [...name2pack.keys()]);
  }
}
