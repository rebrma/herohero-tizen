/* Operations used by the Herohero web client, with only the fields needed on TV. */
(function () {
  'use strict';
  const endpoint = 'https://svc-prod.herohero.co/graphql/';
  const searchUsers = `query SearchUsers($query: String!, $first: Int!) {
    users: searchUsers(query: $query, first: $first) {
      nodes { id name path bio image { url } isDeleted isBlockedByMe hasBlockedMe }
    }
  }`;
  const postFields = `
    id __typename
    ... on CompleteContentPost {
      title text publishedAt user { name path }
      assets {
        __typename
        ... on PostImageAsset { url }
        ... on PostGjirafaAsset { hasVideo thumbnailUrl thumbnail { url } previewStaticUrl duration timestamp }
        ... on PostGjirafaLivestreamAsset { thumbnailUrl }
        ... on PostYoutubeAsset { thumbnailUrl }
      }
    }
    ... on PreviewContentPost {
      title text publishedAt user { name path }
      assets {
        __typename
        ... on PostPreviewImageAsset { url }
        ... on PostPreviewGjirafaAsset { thumbnailUrl thumbnail { url } previewStaticUrl duration previewGjirafaAssetType: type }
        ... on PostPreviewYoutubeAsset { thumbnailUrl }
      }
    }
    ... on LimitedContentPost { publishedAt user { name path } }`;
  const homeProgress = `query InProgressPosts($first: Int = 10, $after: String) {
    inProgressPosts: posts(first: $first, after: $after, filter: {type: IN_PROGRESS}, sort: {by: WATCHED_AT, order: DESC}) {
      nodes { ${postFields} }
    }
  }`;
  const homeFeatured = `query FeaturedPosts($first: Int = 20, $filter: FeaturedPostsFilter, $sort: PostSort) {
    featuredPosts(first: $first, filter: $filter, sort: $sort) { nodes { ${postFields} } }
  }`;
  const postSummary = `query GetPostDetailPageQuery($id: ID!) {
    post(id: $id) { ${postFields} }
  }`;
  const listPosts = `query ListProfileFeedPost($first: Int, $afterPost: String, $postFilter: PostFilter, $postSort: PostSort) {
    posts(first: $first, after: $afterPost, filter: $postFilter, sort: $postSort) {
      pageInfo { hasNextPage endCursor }
      nodes { ${postFields} }
    }
  }`;
  const getMedia = `query GetPostDetailPageQuery($id: ID!) {
    post(id: $id) {
      id __typename
      ... on CompleteContentPost {
        assets {
          __typename
          ... on PostGjirafaAsset { gjirafaId timestamp duration hasVideo isDuplicateAudio videoStreamUrl audioStreamUrl audioStaticUrl }
          ... on PostGjirafaLivestreamAsset { playbackUrl }
          ... on PostBunnyAsset { url }
        }
      }
    }
  }`;
  async function run(operationName, query, variables) {
    const response = await window.HeroAuth.request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operationName, query, variables })
    });
    if (!response.ok) throw new Error('Herohero vrátilo chybu HTTP ' + response.status + '.');
    const body = await response.json();
    if (body.errors && body.errors.length || !body.data) {
      throw new Error('Herohero nemohlo dokončit požadavek.');
    }
    return body.data;
  }
  function secureURL(input) {
    try {
      const parsed = new URL(input);
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : '';
    } catch (e) { return ''; }
  }
  function playbackTimes(asset, video) {
    const durationSeconds = Number.isFinite(asset.duration) && asset.duration > 0 ? asset.duration : null;
    const pos = asset.timestamp;
    const usable = Number.isFinite(pos) && (video ? pos >= 3 : pos > 0) && (!durationSeconds || pos < durationSeconds);
    return {durationSeconds, progressSeconds: usable ? pos : null};
  }
  function postEntry(node) {
    const assets = node.assets || [];
    const medium = assets.find(a => a.__typename === 'PostGjirafaAsset' || a.__typename === 'PostPreviewGjirafaAsset');
    const still = a => a && secureURL((a.thumbnail && a.thumbnail.url) || a.thumbnailUrl || a.previewStaticUrl ||
      (/ImageAsset$/.test(a.__typename) && a.url));
    const image = still(medium) || assets.map(still).find(Boolean) || '';
    const times = playbackTimes(medium || {}, medium && medium.hasVideo);
    const text = node.text || '';
    const locked = node.__typename !== 'CompleteContentPost';
    const slug = (node.user || {}).path || '';
    return {
      id: node.id, slug, creator: (node.user || {}).name || '', locked,
      title: node.title || text.split('\n')[0].slice(0, 130) || (locked ? 'Zamčený příspěvek' : 'Příspěvek'),
      subtitle: (node.user || {}).name || '', description: text,
      image, durationSeconds: times.durationSeconds, progressSeconds: locked ? null : times.progressSeconds,
      date: node.publishedAt || '',
      webUrl: slug ? 'https://herohero.co/' + encodeURIComponent(slug) + '/post/' + encodeURIComponent(node.id) : ''
    };
  }
  function pageOfPosts(conn) {
    const items = (conn.nodes || []).filter(Boolean).map(postEntry);
    items.cursor = conn.pageInfo && conn.pageInfo.hasNextPage ? conn.pageInfo.endCursor : null;
    return items;
  }
  async function inProgress() {
    const data = await run('InProgressPosts', homeProgress, {first: 12, after: null});
    return pageOfPosts(data.inProgressPosts);
  }
  async function featured() {
    const data = await run('FeaturedPosts', homeFeatured, {
      first: 12, filter: {hasVideoAsset: true, localization: 'cs'}, sort: {by: 'VIEWS', order: 'DESC'}
    });
    return pageOfPosts(data.featuredPosts);
  }
  async function postById(id) {
    if (typeof id !== 'string' || !id.trim()) return null;
    const data = await run('GetPostDetailPageQuery', postSummary, {id});
    return data.post ? postEntry(data.post) : null;
  }
  async function search(query) {
    if (!query.trim()) return [];
    const data = await run('SearchUsers', searchUsers, {query: query.trim(), first: 20});
    return data.users.nodes.filter(n => n && !n.isDeleted && !n.isBlockedByMe && !n.hasBlockedMe).map(n => ({
      id: n.id, slug: n.path, name: n.name, subtitle: n.bio || '', image: n.image ? secureURL(n.image.url) : ''
    }));
  }
  async function posts(creator, cursor) {
    const data = await run('ListProfileFeedPost', listPosts, {
      first: 20, afterPost: cursor || null,
      postFilter: {creatorId: creator.id}, postSort: {by: 'PINNED_AT', order: 'DESC'}
    });
    return pageOfPosts(data.posts);
  }
  function playable(url, type) {
    const src = secureURL(url);
    if (!src) return null;
    const path = new URL(src).pathname;
    const mime = /\.m3u8$/i.test(path) ? 'application/vnd.apple.mpegurl'
      : /\.mp3$/i.test(path) ? 'audio/mpeg' : /\.m4a$/i.test(path) ? 'audio/mp4'
      : /\.mp4$/i.test(path) ? type + '/mp4' : '';
    return {url: src, type, mime};
  }
  async function media(post) {
    if (post.locked) return null;
    const result = await run('GetPostDetailPageQuery', getMedia, {id: post.id});
    if (!result.post || result.post.__typename !== 'CompleteContentPost') return null;
    const assets = result.post.assets || [];
    for (const asset of assets) {
      let candidate;
      if (asset.__typename === 'PostGjirafaAsset') {
        candidate = asset.hasVideo ? playable(asset.videoStreamUrl, 'video') : playable(asset.audioStreamUrl || asset.audioStaticUrl, 'audio');
      } else if (asset.__typename === 'PostGjirafaLivestreamAsset') {
        candidate = playable(asset.playbackUrl, 'video');
      } else if (asset.__typename === 'PostBunnyAsset' && /\.(mp4|m3u8)(?:[?#]|$)/i.test(asset.url)) {
        candidate = playable(asset.url, 'video');
      }
      if (candidate) {
        candidate.live = asset.__typename === 'PostGjirafaLivestreamAsset';
        candidate.assetId = asset.gjirafaId || null;
        Object.assign(candidate, playbackTimes(asset, candidate.type === 'video'));
        return candidate;
      }
    }
    return null;
  }
  async function progress(post) {
    const current = await media(post);
    return current ? current.progressSeconds : null;
  }
  const subscriptions = `query ListSubscription($userId: ID!, $after: String, $first: Int!, $orderBy: SubscriptionOrderBy!) {
    subscriptions(userId: $userId, first: $first, after: $after, filter: {expired: false}, orderBy: $orderBy) {
      nodes { creator { id name path image { url } isDeleted hasBlockedMe } }
      pageInfo { hasNextPage endCursor }
    }
  }`;
  const following = `query ListFollowing($userId: ID!, $after: String, $first: Int!) {
    following(userId: $userId, first: $first, after: $after, sortDirection: DESC) {
      nodes { creator { id name path image { url } isDeleted hasBlockedMe } }
      pageInfo { hasNextPage endCursor }
    }
  }`;
  async function feed(cursor) {
    const userId = window.HeroAuth.userId;
    if (!userId) throw new Error('Pro načtení odběrů se přihlas.');
    const state = cursor || {subscriptions: null, following: null, seen: []};
    const seen = new Set(state.seen);
    const rows = [];
    let next = {};
    const sources = [
      ['subscriptions', 'ListSubscription', subscriptions, {first: 20, orderBy: 'CREATOR_LAST_ACTIVITY'}, 'Odběr'],
      ['following', 'ListFollowing', following, {first: 8}, 'Sleduješ']
    ];
    const responses = await Promise.all(sources.map(async ([key, name, query, options]) => {
      if (state[key] === false) return null;
      const data = await run(name, query, Object.assign({userId, after: state[key]}, options));
      return data[key];
    }));
    responses.forEach((conn, index) => {
      const key = sources[index][0];
      next[key] = conn && conn.pageInfo.hasNextPage ? conn.pageInfo.endCursor : false;
      if (!conn) return;
      conn.nodes.forEach(node => {
        const c = node && node.creator;
        if (!c || c.isDeleted || c.hasBlockedMe || seen.has(c.id)) return;
        seen.add(c.id);
        rows.push({id: c.id, name: c.name, slug: c.path, image: c.image ? secureURL(c.image.url) : '', subtitle: sources[index][4]});
      });
    });
    next.seen = Array.from(seen);
    rows.cursor = next.subscriptions || next.following ? next : null;
    return rows;
  }
  window.HeroAPI = { search, posts, media, feed, progress, inProgress, featured, postById };
}());

