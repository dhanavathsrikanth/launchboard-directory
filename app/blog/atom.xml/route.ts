import {feed} from '@/lib/public-api';
export async function GET(){return feed('blog','atom');}
