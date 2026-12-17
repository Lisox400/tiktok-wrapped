import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import legacy from './__fixtures__/export-2022-legacy.json'
import recent from './__fixtures__/export-2025-recent.json'
import { localDayKey, nextDayKey, parseTikTokDate } from './dates'
import { classifyPath, isEmptyExport, parseExport } from './parser'
import { availableYears, computeStats, longestStreak, normalizeSearch, topSearches } from './stats'
import { ExportError, extractExportJson } from './load'
import { generateDemoExport } from './demo'

// Les tests tournent en Europe/Paris (cf. vitest.config.ts).

describe('dates', () => {
  it('interprète les dates TikTok comme UTC et les convertit en heure locale', () => {
    const ts = parseTikTokDate('2022-03-14 23:30:00')!
    expect(new Date(ts).toISOString()).toBe('2022-03-14T23:30:00.000Z')
    expect(new Date(ts).getHours()).toBe(0) // UTC+1 en mars avant le changement d'heure
    expect(localDayKey(ts)).toBe('2022-03-15')
  })

  it('rejette les valeurs illisibles', () => {
    expect(parseTikTokDate('hier')).toBeUndefined()
    expect(parseTikTokDate(null)).toBeUndefined()
  })

  it('gère le changement d’heure pour le jour suivant', () => {
    expect(nextDayKey('2025-03-29')).toBe('2025-03-30')
    expect(nextDayKey('2025-03-30')).toBe('2025-03-31')
    expect(nextDayKey('2024-12-31')).toBe('2025-01-01')
  })
})

describe('classifyPath', () => {
  it.each([
    [['Activity', 'Video Browsing History', 'VideoList'], 'views'],
    [['Your Activity', 'Watch History', 'VideoList'], 'views'],
    [['Activity', 'Like List', 'ItemFavoriteList'], 'likes'],
    [['Your Activity', 'Reposts', 'RepostList'], 'reposts'],
    [['Activity', 'Favorite Videos', 'FavoriteVideoList'], 'favorites'],
    [['Activity', 'Search History', 'SearchList'], 'searches'],
    [['Your Activity', 'Searches', 'SearchList'], 'searches'],
    [['Activity', 'Share History', 'ShareHistoryList'], 'shares'],
    [['Comment', 'Comments', 'CommentsList'], 'comments'],
    [['Direct Messages', 'Chat History', 'ChatHistory', 'Chat History with like_watcher:'], 'dms'],
    [['Activity', 'Following List', 'Following'], 'following'],
    [['Activity', 'Follower List', 'FansList'], 'followers'],
    [['Tiktok Live', 'Watch Live History', 'WatchLiveMap'], null],
    [['Video', 'Videos', 'VideoList'], null],
    [['Activity', 'Login History', 'LoginHistoryList'], null],
  ] as const)('%j → %s', (path, expected) => {
    expect(classifyPath(path)).toBe(expected)
  })
})

describe('parseExport — ancien format (2022)', () => {
  const p = parseExport(legacy)

  it('trouve le pseudo dans le profil', () => {
    expect(p.userName).toBe('utilisateur_test')
  })

  it('classe chaque section, sans compter ses propres vidéos ni les abonnés', () => {
    expect(p.views).toHaveLength(8)
    expect(p.likes).toHaveLength(3)
    expect(p.favorites.map((f) => f.kind).sort()).toEqual(['effect', 'video', 'video'])
    expect(p.searches).toHaveLength(6)
    expect(p.shares).toHaveLength(3)
    expect(p.comments).toHaveLength(2)
    expect(p.dms).toHaveLength(7)
    expect(p.following).toHaveLength(3)
  })

  it('trie les événements et lit les liens "VideoLink"', () => {
    expect(p.likes[0].link).toContain('201')
    expect(p.likes.at(-1)!.link).toContain('203')
  })

  it('extrait l’interlocuteur des DMs, même si son pseudo contient "like"', () => {
    const contacts = new Set(p.dms.map((d) => d.contact))
    expect(contacts).toEqual(new Set(['ami_fictif_un', 'likewatcher_fictif']))
  })
})

describe('parseExport — format récent (2025)', () => {
  const p = parseExport(recent)

  it('lit les clés en minuscules ("date", "link")', () => {
    expect(p.views).toHaveLength(4)
    expect(p.likes[0].link).toContain('7400000000000000101')
  })

  it('ignore les lives (ni vues, ni commentaires de live)', () => {
    expect(p.views.every((v) => !v.link?.includes('live'))).toBe(true)
    expect(p.comments.map((c) => c.text)).not.toContain('fictif')
    expect(p.comments).toHaveLength(4)
  })

  it('lit les reposts et les likes reçus par commentaire', () => {
    expect(p.reposts).toHaveLength(2)
    expect(p.comments.map((c) => c.likes)).toEqual([12, 1204, 0, 87])
  })

  it('répartit les années selon le fuseau local', () => {
    // 2025-12-31 23:10 UTC = 1er janvier 2026 à Paris.
    expect(availableYears(p)).toEqual([2026, 2025, 2024])
  })
})

describe('computeStats — ancien format', () => {
  const s = computeStats(parseExport(legacy), 2022)

  it('vues, temps estimé et rythme', () => {
    const v = s.views!
    expect(v.count).toBe(7) // la vue de 2021 est exclue
    expect(v.estimatedMinutes).toBe(3) // 1 + 2 min ; l’écart de 12 min ne compte pas
    expect(v.topHour).toEqual({ value: 0, count: 4 })
    expect(v.topMonth).toEqual({ value: 2, count: 7 })
    expect(v.topWeekday).toEqual({ value: 1, count: 5 }) // mardi 15 mars 2022
    expect(v.recordDay).toEqual({ value: '2022-03-15', count: 5 })
    expect(v.nightOwlPct).toBeCloseTo((4 / 7) * 100)
    expect(v.longestStreak).toEqual({ days: 2, start: '2022-03-15', end: '2022-03-16' })
    expect(v.activeDays).toBe(3)
  })

  it('likes, favoris, partages, commentaires, abonnements', () => {
    expect(s.likes!.count).toBe(3)
    expect(s.likes!.first.link).toContain('201')
    expect(s.likes!.last.link).toContain('203')
    expect(s.favorites).toEqual({ count: 3, videos: 2 }) // 2 vidéos + 1 effet
    expect(s.reposts).toBeUndefined()
    expect(s.shares).toEqual({ count: 3, topMethod: { value: 'chat_merge', count: 2 } })
    expect(s.comments!.count).toBe(2)
    expect(s.following!.count).toBe(2) // le 30/12/2021 reste en 2021
  })

  it('top recherches normalisées', () => {
    expect(s.searches!.top).toEqual([
      { value: 'recette crêpes', count: 3 },
      { value: 'chat drôle', count: 2 },
      { value: 'lofi', count: 1 },
    ])
  })

  it('DMs : messages envoyés et TikToks partagés par contact', () => {
    expect(s.dms).toEqual({
      sent: 5,
      topContact: { value: 'ami_fictif_un', count: 3 },
      topTikTokContact: { value: 'likewatcher_fictif', count: 2 },
    })
  })

  it('sans likes par commentaire, met en avant les plus récents', () => {
    expect(s.comments!.highlightsBy).toBe('recent')
    expect(s.comments!.highlights.map((c) => c.text)).toEqual([
      'autre commentaire fictif',
      'commentaire fictif',
    ])
  })

  it('attribue une personnalité', () => {
    expect(s.personality.title).toBeTruthy()
  })
})

describe('computeStats — format récent et sections manquantes', () => {
  const s = computeStats(parseExport(recent), 2025)

  it('compare le pseudo sans tenir compte de la casse', () => {
    expect(s.dms).toEqual({
      sent: 1,
      topContact: { value: 'ami.recent', count: 1 },
      topTikTokContact: { value: 'ami.recent', count: 1 },
    })
  })

  it('laisse undefined les sections absentes', () => {
    expect(s.views!.count).toBe(2)
    expect(s.shares).toBeUndefined()
    expect(s.favorites).toBeUndefined()
  })

  it('reposts de l’année', () => {
    expect(s.reposts).toEqual({ count: 2 })
  })

  it('avec les likes par commentaire, met en avant les 3 plus likés', () => {
    expect(s.comments!.count).toBe(4)
    expect(s.comments!.highlightsBy).toBe('likes')
    expect(s.comments!.highlights.map((c) => [c.text, c.likes])).toEqual([
      ['commentaire fictif B', 1204],
      ['commentaire fictif D', 87],
      ['commentaire fictif A', 12],
    ])
  })

  it('déduit les DMs envoyés sans pseudo connu', () => {
    const p = parseExport(recent)
    delete p.userName
    expect(computeStats(p, 2025).dms!.sent).toBe(1)
  })
})

describe('helpers', () => {
  it('normalizeSearch', () => {
    expect(normalizeSearch('  #Crêpes   Bretonnes ')).toBe('crepes bretonnes')
  })

  it('topSearches limite à 5', () => {
    const terms = ['a', 'b', 'c', 'd', 'e', 'f', 'a']
    expect(topSearches(terms)).toHaveLength(5)
    expect(topSearches(terms)[0]).toEqual({ value: 'a', count: 2 })
  })

  it('longestStreak', () => {
    expect(longestStreak([])).toEqual({ days: 0, start: '', end: '' })
    expect(longestStreak(['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-03']).days).toBe(3)
  })

  it('isEmptyExport', () => {
    expect(isEmptyExport(parseExport({ foo: [{ bar: 1 }] }))).toBe(true)
    expect(isEmptyExport(parseExport(legacy))).toBe(false)
  })
})

describe('extractExportJson', () => {
  const enc = (s: string) => new TextEncoder().encode(s)

  it('lit un .json', async () => {
    await expect(extractExportJson(enc('{"a":1}'), 'user_data.json')).resolves.toEqual({ a: 1 })
  })

  it('lit le JSON contenu dans un .zip', async () => {
    const zip = new JSZip()
    zip.file('readme.json', '{"other":true}')
    zip.file('user_data_tiktok.json', JSON.stringify(recent))
    const bytes = await zip.generateAsync({ type: 'uint8array' })
    const progress: number[] = []
    const json = await extractExportJson(bytes, 'export.zip', (f) => progress.push(f))
    expect(parseExport(json).userName).toBe('Test.Recent')
    expect(progress.at(-1)).toBe(1)
  })

  it('détecte un export au format TXT', async () => {
    const zip = new JSZip()
    zip.file('Activity/Browsing History.txt', 'Date: 2024-01-01 00:00:00')
    const bytes = await zip.generateAsync({ type: 'uint8array' })
    await expect(extractExportJson(bytes, 'export.zip')).rejects.toMatchObject({
      code: 'txt-format',
    })
    await expect(extractExportJson(enc('Date: x'), 'Browsing History.txt')).rejects.toBeInstanceOf(
      ExportError,
    )
  })

  it('signale un JSON invalide et un fichier non pris en charge', async () => {
    await expect(extractExportJson(enc('{oops'), 'a.json')).rejects.toMatchObject({
      code: 'invalid-json',
    })
    await expect(extractExportJson(enc('GIF89a'), 'a.gif')).rejects.toMatchObject({
      code: 'unsupported-file',
    })
  })
})

describe('démo', () => {
  const now = new Date(2026, 11, 17, 20)
  const p = parseExport(generateDemoExport(now))

  it('est déterministe et couvre deux années', () => {
    expect(parseExport(generateDemoExport(now)).views.length).toBe(p.views.length)
    expect(availableYears(p)).toEqual([2026, 2025])
  })

  it('produit des stats complètes et plausibles', () => {
    const s = computeStats(p, 2026)
    expect(s.views!.count).toBeGreaterThan(10000)
    expect(s.views!.estimatedMinutes).toBeGreaterThan(1000)
    expect(s.likes!.count).toBeGreaterThan(500)
    expect(s.searches!.top[0].value).toBe('recette pâtes crémeuses')
    expect(s.dms!.topContact!.value).toBe('camille.pxl')
    expect(s.following!.count).toBeGreaterThan(10)
    expect(s.personality.id).toBeTruthy()
  })
})
