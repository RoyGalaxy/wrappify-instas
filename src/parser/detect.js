// Detects whether an archive is a valid Meta Instagram export (HTML or JSON)
// and catalogs which sections exist vs are missing.

export function detectArchive(vfs) {
  const paths = vfs.list();
  if (!paths.length) {
    return { valid: false, format: null, reason: 'This archive is empty.' };
  }

  const lower = paths.map((p) => p.toLowerCase());
  const htmlCount = lower.filter((p) => p.endsWith('.html')).length;
  const jsonCount = lower.filter((p) => p.endsWith('.json')).length;
  const emptySections = lower.filter((p) => p.endsWith('/no-data.txt') || p === 'no-data.txt').length;

  const isFacebookOnly =
    lower.some((p) => p.includes('your_facebook_activity/')) &&
    !lower.some((p) => p.includes('your_instagram_activity/') || p.includes('instagram_profile_information'));

  if (isFacebookOnly) {
    return {
      valid: false,
      format: null,
      reason: 'This looks like a Facebook export rather than an Instagram export. Please select only your Instagram profile in Meta Accounts Center.',
    };
  }

  const igSignals = [
    /(?:^|\/)start_here\.html$/i,
    /your_instagram_activity\//i,
    /personal_information\/personal_information\/(?:personal_information|instagram_profile_information)\.(html|json)$/i,
    /messages\/inbox\/[^/]+\/message_\d+\.(html|json)$/i,
    /likes\/liked_posts\.(html|json)$/i,
    /saved\/saved_posts\.(html|json)$/i,
    /story_interactions\/stories_viewed\.(html|json)$/i,
    /followers_and_following\/(?:followers_\d+|following)\.(html|json)$/i,
  ];
  const hasIgSignal = lower.some((p) => igSignals.some((re) => re.test(p)));

  if (!hasIgSignal) {
    return {
      valid: false,
      format: null,
      reason: 'No Instagram export files were found inside this ZIP. Make sure you upload the original archive downloaded from Meta Accounts Center.',
    };
  }

  // Determine HTML vs JSON based on key data files
  const keyHtml = lower.filter((p) =>
    /(?:message_\d+|liked_posts|saved_posts|stories_viewed|story_likes|following|followers_\d+|personal_information|login_activity)\.html$/i.test(p)
  ).length;
  const keyJson = lower.filter((p) =>
    /(?:message_\d+|liked_posts|saved_posts|stories_viewed|story_likes|following|followers_\d+|personal_information|login_activity)\.json$/i.test(p)
  ).length;

  let format = null;
  if (keyHtml >= keyJson && keyHtml > 0) format = 'html';
  else if (keyJson > 0) format = 'json';
  else format = htmlCount >= jsonCount ? 'html' : 'json';

  const ext = format;
  const sections = {
    profile: vfs.has(`personal_information/personal_information/personal_information.${ext}`)
      || vfs.has(`personal_information/personal_information/instagram_profile_information.${ext}`),
    messages: vfs.listInboxThreads(ext).length > 0,
    liked: vfs.has(`your_instagram_activity/likes/liked_posts.${ext}`),
    saved: vfs.has(`your_instagram_activity/saved/saved_posts.${ext}`),
    collections: vfs.has(`your_instagram_activity/saved/saved_collections.${ext}`),
    reelsViewed: vfs.has(`your_instagram_activity/story_interactions/stories_viewed.${ext}`),
    storyLikes: vfs.has(`your_instagram_activity/story_interactions/story_likes.${ext}`),
    polls: vfs.has(`your_instagram_activity/story_interactions/polls.${ext}`),
    comments: vfs.listMultiPart('your_instagram_activity/comments/', 'post_comments_', ext).length > 0,
    stories: vfs.has(`your_instagram_activity/media/stories.${ext}`)
      || vfs.has(`logged_information/past_instagram_insights/stories.${ext}`),
    audienceInsights: vfs.has(`logged_information/past_instagram_insights/audience_insights.${ext}`),
    followers: vfs.listMultiPart('connections/followers_and_following/', 'followers_', ext).length > 0,
    following: vfs.has(`connections/followers_and_following/following.${ext}`),
    logins: vfs.has(`security_and_login_information/login_and_profile_creation/login_activity.${ext}`),
    advertisers: vfs.has(`ads_information/instagram_ads_and_businesses/advertisers_using_your_activity_or_information.${ext}`),
    offMeta: vfs.listByPrefix('apps_and_websites_off_of_instagram/apps_and_websites/your_activity_off_meta_technologies').length > 0,
  };

  return {
    valid: true,
    format,
    htmlCount,
    jsonCount,
    emptySections,
    sections,
  };
}
