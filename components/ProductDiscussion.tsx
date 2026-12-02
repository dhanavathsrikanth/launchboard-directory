'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Heart, MessageCircle, Share2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { setDiscussionLike } from '@/lib/actions/discussion';
import type { DiscussionData, DiscussionImage, DiscussionPost } from '@/lib/discussion-input';
import { mentionTokens } from '@/lib/discussion-mentions';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { DiscussionComposer } from './DiscussionComposer';
import styles from './ProductDiscussion.module.css';

function MentionBody({post}:{post:DiscussionPost}) {
  const parts:ReactNode[]=[];let end=0;
  for(const token of mentionTokens(post.body)) {
    const person=post.mentions?.find(person=>person.username===token.username);
    if(!person)continue;
    parts.push(post.body.slice(end,token.start));
    parts.push(<Link key={token.start} className={styles.mention} href={`/makers/${person.username}`} title={person.name}>{post.body.slice(token.start,token.end)}</Link>);
    end=token.end;
  }
  parts.push(post.body.slice(end));return <>{parts}</>;
}

function Post({
  post,
  rootId,
  isCollapsed,
  onToggleCollapse,
  onReply,
  onLike,
  onImage,
  onShare,
}: {
  post: DiscussionPost;
  rootId?: string;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onReply: () => void;
  onLike: (liked: boolean) => Promise<void>;
  onImage: (image: DiscussionImage, trigger: HTMLButtonElement) => void;
  onShare: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);

  return (
    <article
      id={`post-${post.id}`}
      data-discussion-post={post.id}
      className={`${styles.post} ${rootId ? styles.reply : ''} ${post.isMaker ? styles.makerReply : ''}`}
    >
      <div className={styles.avatarColumn}>
        <span
          className={`${styles.avatar} ${post.isMaker ? 'border-2 border-blue-500 bg-blue-50 text-blue-700' : ''}`}
          aria-hidden="true"
        >
          {post.author.slice(0, 1).toUpperCase()}
        </span>
      </div>
      <div className={styles.postBody}>
        <div className={styles.byline}>
          {post.authorHandle ? (
            <Link className={styles.author} href={`/makers/${post.authorHandle}`}>
              {post.author}
            </Link>
          ) : (
            <strong>{post.author}</strong>
          )}
          {post.isMaker && (
            <span className={styles.makerBadge}>
              Maker
            </span>
          )}
          <span>·</span>
          <a href={`#post-${post.id}`}>
            <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC'}>
              {new Date(post.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}
            </time>
          </a>

          {!rootId && post.replies > 0 && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={styles.collapseBtn}
              title={isCollapsed ? 'Expand thread' : 'Collapse thread'}
              aria-label={isCollapsed ? 'Expand thread' : 'Collapse thread'}
            >
              {isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          )}
        </div>

        {post.body && <p className={styles.body}><MentionBody post={post} /></p>}

        {post.images.length > 0 && (
          <div className={styles.postImages} data-count={post.images.length}>
            {post.images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={event => onImage(image, event.currentTarget)}
                aria-label={`Enlarge image ${index + 1} from ${post.author}`}
              >
                <img
                  src={`/api/discussion/images/${image.id}`}
                  alt={image.alt || `Image ${index + 1} shared by ${post.author}`}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}

        <div className={styles.postActions}>
          <button type="button" onClick={onReply} aria-label={`Reply to ${post.author}`}>
            <MessageCircle size={15} />
            <span>Reply</span>
          </button>

          <button
            type="button"
            aria-label={`${post.liked ? 'Unlike' : 'Like'} post by ${post.author}`}
            aria-pressed={post.liked}
            disabled={busy}
            className={post.liked ? styles.liked : ''}
            onClick={async () => {
              setBusy(true);
              try {
                await onLike(!post.liked);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Heart size={15} />
            <span className={styles.likeCount}>
              {post.likes > 0 ? `${post.likes} ` : ''}
              {post.liked ? 'Liked' : 'Like'}
            </span>
          </button>

          <button type="button" onClick={() => void onShare()} aria-label="Share post">
            <Share2 size={15} />
            <span>Share</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductDiscussion({
  productId,
  slug,
  initial,
  user,
}: {
  productId: string;
  slug: string;
  initial: DiscussionData;
  user: { id: string; name: string } | null;
}) {
  const [data, setData] = useState(initial);
  const [order, setOrder] = useState<'latest' | 'top' | 'maker'>('latest');
  const [loading, setLoading] = useState(false);
  const [nextOffset, setNextOffset] = useState(initial.posts.length);
  const [message, setMessage] = useState('');
  const [replyTo, setReplyTo] = useState<{ rootId: string; post: DiscussionPost } | null>(null);
  const [threads, setThreads] = useState<Record<string, { posts: DiscussionPost[]; hasMore: boolean; nextOffset: number }>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [collapsedThreads, setCollapsedThreads] = useState<Record<string, boolean>>({});
  const [threadBusy, setThreadBusy] = useState<string | null>(null);
  const [image, setImage] = useState<DiscussionImage | null>(null);
  const imageTrigger = useRef<HTMLButtonElement | null>(null);
  const permalinkScrolled = useRef(false);
  const signin = `/auth/sign-in?next=${encodeURIComponent(`/products/${slug}#comments`)}`;

  async function fetchPosts(nextOrder = order, append = false) {
    setLoading(true);
    setMessage('');
    try {
      const response = await fetch(`/api/discussion?productId=${productId}&order=${nextOrder}&offset=${append ? nextOffset : 0}`);
      if (!response.ok) throw new Error();
      const result = await response.json() as DiscussionData;
      setNextOffset((append ? nextOffset : 0) + result.posts.length);
      setData(previous => ({
        ...result,
        posts: append
          ? [...previous.posts, ...result.posts.filter(post => !previous.posts.some(old => old.id === post.id))]
          : result.posts,
      }));
      setOrder(nextOrder);
    } catch {
      setMessage('The discussion could not be loaded. Try again.');
    } finally {
      setLoading(false);
    }
  }

  async function loadReplies(parentId: string, append = false) {
    setThreadBusy(parentId);
    try {
      const response = await fetch(`/api/discussion?productId=${productId}&parentId=${parentId}&offset=${append ? (threads[parentId]?.nextOffset ?? 0) : 0}`);
      if (!response.ok) throw new Error();
      const result = await response.json() as { posts: DiscussionPost[]; hasMore: boolean; nextOffset: number };
      setThreads(previous => ({
        ...previous,
        [parentId]: {
          ...result,
          posts: append
            ? [...(previous[parentId]?.posts ?? []), ...result.posts.filter(post => !previous[parentId]?.posts.some(old => old.id === post.id))]
            : result.posts,
        },
      }));
      setExpanded(previous => ({ ...previous, [parentId]: true }));
    } catch {
      setMessage('Replies could not be loaded. Try again.');
    } finally {
      setThreadBusy(null);
    }
  }

  function updatePost(id: string, update: (post: DiscussionPost) => DiscussionPost) {
    setData(previous => ({ ...previous, posts: previous.posts.map(post => post.id === id ? update(post) : post) }));
    setThreads(previous => Object.fromEntries(Object.entries(previous).map(([root, thread]) => [root, { ...thread, posts: thread.posts.map(post => post.id === id ? update(post) : post) }])));
  }

  async function like(post: DiscussionPost, liked: boolean) {
    if (!user) {
      window.location.assign(signin);
      return;
    }
    try {
      const result = await setDiscussionLike(post.id, liked);
      if (result.error) {
        setMessage(result.error);
        return;
      }
      updatePost(post.id, current => ({ ...current, liked: result.liked!, likes: result.likes! }));
    } catch {
      setMessage('Your like could not be saved. Try again.');
    }
  }

  async function share(post: DiscussionPost) {
    const url = `${window.location.origin}/products/${slug}#post-${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Post link copied.');
    } catch {
      setMessage(`Copy this post link: ${url}`);
    }
  }

  function toggleCollapse(postId: string) {
    setCollapsedThreads(prev => ({ ...prev, [postId]: !prev[postId] }));
  }

  function card(post: DiscussionPost, rootId?: string) {
    const root = rootId ?? post.id;
    return (
      <Post
        key={post.id}
        post={post}
        rootId={rootId}
        isCollapsed={collapsedThreads[root]}
        onToggleCollapse={() => toggleCollapse(root)}
        onLike={liked => like(post, liked)}
        onReply={() => {
          if (!user) {
            window.location.assign(signin);
            return;
          }
          setReplyTo({ rootId: root, post });
          void loadReplies(root);
        }}
        onShare={() => share(post)}
        onImage={(next, trigger) => {
          imageTrigger.current = trigger;
          setImage(next);
        }}
      />
    );
  }

  useEffect(() => {
    const id = window.location.hash.replace('#post-', '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) return;
    fetch(`/api/discussion/post?id=${id}`).then(async response => {
      if (!response.ok) return;
      const result = await response.json() as { post: DiscussionPost; parent: DiscussionPost | null; productId: string };
      if (result.productId !== productId) return;
      const root = result.parent ?? result.post;
      setData(previous => previous.posts.some(post => post.id === root.id) ? previous : { ...previous, posts: [root, ...previous.posts] });
      if (result.parent) {
        await loadReplies(root.id);
        setThreads(previous => ({
          ...previous,
          [root.id]: {
            posts: [result.post, ...(previous[root.id]?.posts ?? []).filter(post => post.id !== result.post.id)],
            hasMore: previous[root.id]?.hasMore ?? false,
            nextOffset: previous[root.id]?.nextOffset ?? 0,
          },
        }));
      }
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    if (permalinkScrolled.current || !window.location.hash.startsWith('#post-')) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ block: 'center' });
      permalinkScrolled.current = true;
    }
  }, [data.posts, threads]);

  const hasMakerPost = data.posts.some(p => p.isMaker);

  return (
    <section className={styles.discussion} id="comments" aria-labelledby="discussion-title">
      <div className={styles.heading}>
        <div className="flex items-center gap-2">
          <h2 id="discussion-title">Discussion</h2>
          {hasMakerPost && (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
              <Sparkles className="size-3" /> Founder is active
            </span>
          )}
        </div>

        {/* Advance mode sort tabs */}
        <div className={styles.sort} aria-label="Discussion order">
          <button
            type="button"
            aria-pressed={order === 'latest'}
            disabled={loading}
            onClick={() => void fetchPosts('latest')}
          >
            Latest
          </button>
          <button
            type="button"
            aria-pressed={order === 'top'}
            disabled={loading}
            onClick={() => void fetchPosts('top')}
          >
            Top
          </button>
          <button
            type="button"
            aria-pressed={order === 'maker'}
            disabled={loading}
            onClick={() => void fetchPosts('maker')}
          >
            Maker Q&A
          </button>
        </div>
      </div>

      {user ? (
        <DiscussionComposer productId={productId} author={user.name} onPublished={() => fetchPosts()} />
      ) : (
        <div className={styles.signin}>
          <strong>Have something to add?</strong>
          <p>Ask a question, share feedback, or reply directly to the maker.</p>
          <Link href={signin}>Sign in to join the discussion</Link>
        </div>
      )}

      {message && <p role="status" className={styles.status}>{message}</p>}

      <div className={styles.feed} aria-busy={loading}>
        {data.posts.map(post => {
          const isCollapsed = collapsedThreads[post.id];

          return (
            <div key={post.id} className={styles.conversation}>
              {card(post)}

              {/* Collapsed Thread Indicator */}
              {isCollapsed && post.replies > 0 ? (
                <div
                  className={styles.collapsedNotice}
                  onClick={() => toggleCollapse(post.id)}
                  role="button"
                  tabIndex={0}
                >
                  ▶ Thread collapsed ({post.replies} {post.replies === 1 ? 'reply' : 'replies'}) · Click to expand
                </div>
              ) : (
                <>
                  {post.replies > 0 && (
                    <button
                      type="button"
                      className={styles.showReplies}
                      disabled={threadBusy === post.id}
                      onClick={() =>
                        expanded[post.id]
                          ? setExpanded(previous => ({ ...previous, [post.id]: false }))
                          : void loadReplies(post.id)
                      }
                    >
                      {threadBusy === post.id
                        ? 'Loading replies…'
                        : expanded[post.id]
                        ? 'Hide replies'
                        : `Show ${post.replies} ${post.replies === 1 ? 'reply' : 'replies'}`}
                    </button>
                  )}

                  {expanded[post.id] && threads[post.id]?.posts.map(reply => card(reply, post.id))}

                  {expanded[post.id] && threads[post.id]?.hasMore && (
                    <button
                      type="button"
                      className={styles.showReplies}
                      disabled={threadBusy === post.id}
                      onClick={() => void loadReplies(post.id, true)}
                    >
                      Load more replies
                    </button>
                  )}

                  {replyTo?.rootId === post.id && user && (
                    <div className={styles.replyComposer}>
                      <p>Replying to <strong>{replyTo.post.author}</strong></p>
                      <DiscussionComposer
                        key={replyTo.post.id}
                        productId={productId}
                        parentId={post.id}
                        replyHandle={replyTo.post.authorHandle}
                        replyPostId={replyTo.post.id}
                        author={user.name}
                        onCancel={() => setReplyTo(null)}
                        onPublished={async () => {
                          await loadReplies(post.id);
                          await fetchPosts();
                          setReplyTo(null);
                        }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}

        {!data.posts.length && (
          <div className={styles.empty}>
            <MessageCircle />
            <strong>
              {order === 'maker' ? 'No maker responses yet' : 'Start the conversation'}
            </strong>
            <p>
              {order === 'maker'
                ? 'The founder has not answered any community questions in this thread yet.'
                : 'Ask the maker a question or share a useful first impression.'}
            </p>
          </div>
        )}
      </div>

      {data.hasMore && (
        <button
          type="button"
          className={styles.loadMore}
          disabled={loading}
          onClick={() => void fetchPosts(order, true)}
        >
          {loading ? 'Loading…' : 'Load more posts'}
        </button>
      )}

      <Dialog open={Boolean(image)} onOpenChange={open => { if (!open) setImage(null); }}>
        <DialogContent
          onCloseAutoFocus={event => {
            event.preventDefault();
            imageTrigger.current?.focus();
          }}
          className="w-[94vw] max-w-none gap-0 overflow-hidden bg-white p-0 sm:max-w-[1100px]"
        >
          <div className="border-b px-5 py-4 pr-12">
            <DialogTitle className="text-sm">Discussion image</DialogTitle>
            <DialogDescription className="mt-1 text-xs">
              {image?.alt || 'Image shared in this conversation.'}
            </DialogDescription>
          </div>
          {image && (
            <img
              className="max-h-[78vh] w-full bg-slate-50 object-contain"
              src={`/api/discussion/images/${image.id}`}
              alt={image.alt || 'Image shared in this discussion'}
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
