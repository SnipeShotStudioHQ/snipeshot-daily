import { reddit } from '@devvit/web/server';
import { todayKey } from './daily';

export const createPost = async () => {
  return await reddit.submitCustomPost({
    title: `Snipe Shot Daily - ${todayKey()}`,
  });
};
