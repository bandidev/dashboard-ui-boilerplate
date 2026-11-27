import { Fragment, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  CircleCheck,
  Image as ImageIcon,
  Settings,
  Settings2,
  Shield,
  UserRoundCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toAbsoluteUrl } from '@/lib/helpers';
import { DEFAULT_NOTIFICATIONS } from '@/mocks';
import { AvatarGroup } from '@/components/common';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  AvatarIndicator,
  AvatarStatus,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

function CloudUploadIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.63821 2.60467C4.81926 2.60467 3.32474 3.99623 3.16201 5.77252C3.1386 6.02803 2.92413 6.22253 2.66871 6.22227C1.74915 6.22149 0.976744 6.9868 0.976744 7.90442C0.976744 8.83344 1.72988 9.58657 2.65891 9.58657H3.09302C3.36274 9.58657 3.5814 9.80523 3.5814 10.0749C3.5814 10.3447 3.36274 10.5633 3.09302 10.5633H2.65891C1.19044 10.5633 0 9.37292 0 7.90442C0 6.58614 0.986948 5.48438 2.24496 5.27965C2.62863 3.20165 4.44941 1.62793 6.63821 1.62793C8.26781 1.62793 9.69282 2.50042 10.4729 3.80193C12.3411 3.72829 14 5.2564 14 7.18091C14 8.93508 12.665 10.3769 10.9552 10.5466C10.6868 10.5733 10.4476 10.3773 10.421 10.1089C10.3943 9.84052 10.5903 9.60135 10.8587 9.57465C12.0739 9.45406 13.0233 8.42802 13.0233 7.18091C13.0233 5.74002 11.6905 4.59666 10.2728 4.79968C10.0642 4.82957 9.85672 4.72382 9.76028 4.53181C9.18608 3.38796 8.00318 2.60467 6.63821 2.60467Z"
        fill="#99A1B7"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M6.99909 8.01611L8.28162 9.29864C8.47235 9.48937 8.78158 9.48937 8.97231 9.29864C9.16303 9.10792 9.16303 8.79874 8.97231 8.60802L7.57465 7.2103C7.25675 6.89247 6.74143 6.89247 6.42353 7.2103L5.02585 8.60802C4.83513 8.79874 4.83513 9.10792 5.02585 9.29864C5.21657 9.48937 5.5258 9.48937 5.71649 9.29864L6.99909 8.01611Z"
        fill="#99A1B7"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.00009 12.372C7.2698 12.372 7.48846 12.1533 7.48846 11.8836V7.97665C7.48846 7.70694 7.2698 7.48828 7.00009 7.48828C6.73038 7.48828 6.51172 7.70694 6.51172 7.97665V11.8836C6.51172 12.1533 6.73038 12.372 7.00009 12.372Z"
        fill="#99A1B7"
      />
    </svg>
  );
}

function NotificationAvatar({ avatar, status = 'online' }) {
  return (
    <Avatar>
      <AvatarImage
        src={toAbsoluteUrl(
          avatar.startsWith('/') ? avatar : `/media/avatars/${avatar}`,
        )}
        alt="avatar"
      />
      <AvatarFallback>CH</AvatarFallback>
      <AvatarIndicator className="-end-1.5 -bottom-1.5">
        <AvatarStatus variant={status} className="size-2.5" />
      </AvatarIndicator>
    </Avatar>
  );
}

function NotificationHeadline({ item, boldLink = false }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="text-sm font-medium mb-px">
        <Link to="#" className="hover:text-primary text-mono font-semibold">
          {item.userName}
        </Link>
        <span className="text-secondary-foreground"> {item.description} </span>
        {item.link && (
          <Link
            to="#"
            className={`hover:text-primary text-primary${boldLink ? ' font-semibold' : ''}`}
          >
            {item.link}
          </Link>
        )}
        {item.label && (
          <span className="text-secondary-foreground"> {item.label}</span>
        )}
      </div>
      <span className="flex items-center text-xs font-medium text-muted-foreground">
        {item.time}
        {item.meta && (
          <>
            <span className="rounded-full size-1 bg-mono/30 mx-1.5" />
            {item.meta}
          </>
        )}
      </span>
    </div>
  );
}

function ActionButtons({ item, onAction }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button
        size="sm"
        variant="outline"
        onClick={() => onAction?.(item, 'decline')}
      >
        Decline
      </Button>
      <Button
        size="sm"
        variant="mono"
        onClick={() => onAction?.(item, 'accept')}
      >
        Accept
      </Button>
    </div>
  );
}

function CommentReplyBox({ item, onReply }) {
  const [reply, setReply] = useState('');

  return (
    <Card className="shadow-none flex flex-col gap-2.5 p-3.5 rounded-lg bg-muted/70">
      <div className="text-sm font-semibold text-secondary-foreground mb-px">
        {item.mention && (
          <Link to="#" className="hover:text-primary text-mono font-semibold">
            {item.mention}{' '}
          </Link>
        )}
        <span className="text-secondary-foreground font-medium">
          {item.text}
        </span>
      </div>
      <div className="relative sm:max-w-full w-full">
        <ImageIcon className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground size-4" />
        <Input
          type="text"
          placeholder="Reply"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && reply.trim()) {
              onReply?.(item, reply.trim());
              setReply('');
            }
          }}
          className="w-full"
        />
      </div>
    </Card>
  );
}

function NotificationItem({ item, onAction, onReply }) {
  if (item.type === 'verified') {
    return (
      <div className="flex items-center grow gap-2.5 px-5">
        <div className="flex items-center justify-center size-8 bg-green-500/10 rounded-full border border-green-500/20">
          <Check className="size-4 text-green-500" />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-secondary-foreground">
            {item.message}
          </span>
          <span className="font-medium text-muted-foreground text-xs">
            {item.time}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex grow gap-2.5 px-5">
      <NotificationAvatar avatar={item.avatar} status={item.status} />

      <div className="flex flex-col gap-3 grow">
        <NotificationHeadline
          item={item}
          boldLink={item.type === 'user_request' || item.type === 'works'}
        />

        {item.type === 'comment' && (
          <CommentReplyBox item={item} onReply={onReply} />
        )}

        {item.type === 'tags' && item.tags && (
          <div className="flex flex-wrap gap-2.5">
            {item.tags.map((tag) => (
              <Badge
                key={tag.label}
                size="sm"
                variant={tag.variant}
                appearance="light"
              >
                {tag.label}
              </Badge>
            ))}
          </div>
        )}

        {item.type === 'request' && (
          <ActionButtons item={item} onAction={onAction} />
        )}

        {item.type === 'file' && item.file && (
          <Card className="shadow-none flex items-center flex-row gap-1.5 p-2.5 rounded-lg bg-muted/70">
            {item.file.framed ? (
              <div className="flex items-center justify-center w-[26px] h-[30px] shrink-0 bg-background rounded-sm border border-border">
                <img
                  src={toAbsoluteUrl(item.file.icon)}
                  className="h-5"
                  alt={item.file.name}
                />
              </div>
            ) : (
              <img
                src={toAbsoluteUrl(item.file.icon)}
                className="h-5"
                alt={item.file.name}
              />
            )}
            <Link
              to="#"
              className="hover:text-primary font-medium text-secondary-foreground text-xs me-1"
            >
              {item.file.name}
            </Link>
            <span className="font-medium text-muted-foreground text-xs">
              {item.file.edited}
            </span>
          </Card>
        )}

        {item.type === 'user_request' && item.profile && (
          <>
            <Card className="shadow-none flex items-center flex-row justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-muted/70">
              <div className="flex flex-col">
                <Link
                  to="#"
                  className="hover:text-primary font-medium text-mono text-xs"
                >
                  {item.profile.name}
                </Link>
                <Link
                  to="#"
                  className="hover:text-primary text-muted-foreground font-medium text-xs"
                >
                  {item.profile.email}
                </Link>
              </div>
              <Link
                to="#"
                className="hover:text-primary text-secondary-foreground font-medium text-xs"
              >
                Go to profile
              </Link>
            </Card>
            <ActionButtons item={item} onAction={onAction} />
          </>
        )}

        {item.type === 'attachments' &&
          item.files?.map((file) => (
            <Card
              key={file.name}
              className="shadow-none flex items-center justify-between flex-row gap-1.5 p-2.5 rounded-lg bg-muted/70"
            >
              <div className="flex items-center gap-1.5">
                <img
                  src={toAbsoluteUrl(file.icon)}
                  className="h-6"
                  alt={file.name}
                />
                <div className="flex flex-col gap-0.5">
                  <Link
                    to="#"
                    className="hover:text-primary font-medium text-secondary-foreground text-xs"
                  >
                    {file.name}
                  </Link>
                  <span className="font-medium text-muted-foreground text-xs">
                    {file.size}
                  </span>
                </div>
              </div>
              <Button variant="ghost" mode="icon">
                <CloudUploadIcon />
              </Button>
            </Card>
          ))}

        {item.type === 'task' && item.task && (
          <Card className="shadow-none p-3.5 gap-3.5 rounded-lg bg-muted/70">
            <div className="flex items-center justify-between flex-wrap gap-2.5">
              <div className="flex flex-col gap-1">
                <span className="font-medium text-mono text-xs">
                  {item.task.title}
                </span>
                <span className="font-medium text-muted-foreground text-xs">
                  {item.task.dueDate}
                </span>
              </div>
              <div className="flex -space-x-2">
                {item.task.assignees?.map((src, idx) => (
                  <Avatar key={idx} className="size-6">
                    <AvatarImage src={toAbsoluteUrl(src)} alt="assignee" />
                    <AvatarFallback>CH</AvatarFallback>
                  </Avatar>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {item.task.tags?.map((tag) => (
                <Badge
                  key={tag.label}
                  size="sm"
                  variant={tag.variant}
                  appearance="light"
                >
                  {tag.label}
                </Badge>
              ))}
            </div>
          </Card>
        )}

        {item.type === 'meeting' && item.meeting && (
          <>
            <Card className="shadow-none p-2.5 rounded-lg bg-muted/70">
              <div className="flex items-center justify-between flex-wrap gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="border border-yellow-400/20 rounded-lg">
                    <div className="flex items-center justify-center border-b border-b-yellow-400/20 bg-yellow-400/10 rounded-t-lg">
                      <span className="text-xs text-yellow-500 font-medium p-1.5">
                        {item.meeting.month}
                      </span>
                    </div>
                    <div className="flex items-center justify-center size-9">
                      <span className="font-semibold text-mono text-md tracking-tight">
                        {item.meeting.day}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Link
                      to="#"
                      className="hover:text-primary font-medium text-secondary-foreground text-xs"
                    >
                      {item.meeting.title}
                    </Link>
                    <span className="font-medium text-secondary-foreground text-xs">
                      {item.meeting.schedule}
                    </span>
                  </div>
                </div>

                {item.meeting.attendees && (
                  <AvatarGroup size="size-6" group={item.meeting.attendees} />
                )}
              </div>
            </Card>
            <ActionButtons item={item} onAction={onAction} />
          </>
        )}

        {item.type === 'works' && item.works && (
          <div className="flex items-center gap-2.5">
            {item.works.map((work) => (
              <Card
                key={work.id}
                className="shadow-none flex flex-col gap-3.5 bg-muted/70 w-40 overflow-hidden"
              >
                <div
                  className="bg-cover bg-center bg-no-repeat shrink-0 h-24 bg-accent"
                  style={{
                    backgroundImage: `url(${toAbsoluteUrl(`/media/images/600x600/${work.image}`)})`,
                  }}
                />
                <div className="px-2.5 pb-2">
                  <Link
                    to="#"
                    className="font-medium block text-secondary-foreground hover:text-primary text-xs leading-4 mb-0.5"
                  >
                    {work.title}
                  </Link>
                  <div className="text-xs font-medium text-muted-foreground">
                    Token ID:
                    <span className="text-xs font-medium text-secondary-foreground">
                      {work.id}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {item.type === 'file_request' && item.file && (
          <>
            <Card className="shadow-none flex items-center flex-row gap-1.5 p-2.5 rounded-lg bg-muted/70">
              <div className="flex items-center justify-center w-[26px] h-[30px] shrink-0 bg-white rounded-sm border border-border">
                <img
                  src={toAbsoluteUrl(item.file.icon)}
                  className="h-5"
                  alt={item.file.name}
                />
              </div>
              <Link
                to="#"
                className="hover:text-primary font-medium text-secondary-foreground text-xs me-1"
              >
                {item.file.name}
              </Link>
              <span className="font-medium text-muted-foreground text-xs">
                {item.file.edited}
              </span>
            </Card>
            <ActionButtons item={item} onAction={onAction} />
          </>
        )}

        {item.type === 'permission_granted' && (
          <Card className="shadow-none flex items-center flex-row gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted/70">
            <UserRoundCheck size={16} className="text-green-500 text-base" />
            <span className="font-medium text-green-500 text-sm">
              {item.notice}
            </span>
          </Card>
        )}

        {item.type === 'connection' && (
          <div className="flex flex-wrap gap-2.5">
            <Button size="sm" variant="outline">
              <CircleCheck /> Connected
            </Button>
            <Button size="sm" variant="mono">
              Go to profile
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

const DEFAULT_TABS = [
  { key: 'all', label: 'All' },
  { key: 'inbox', label: 'Inbox', dot: true },
  { key: 'team', label: 'Team' },
  { key: 'following', label: 'Following' },
];

export function NotificationsSheet({
  trigger,
  tabs = DEFAULT_TABS,
  data = DEFAULT_NOTIFICATIONS,
  routes = {},
  onAction,
  onReply,
  onArchiveAll,
  onMarkAllRead,
}) {
  const membersRoute = routes.members || '#';
  const settingsRoute = routes.settings || '#';

  return (
    <Sheet>
      <SheetTrigger asChild>
        {trigger || (
          <Button
            variant="ghost"
            mode="icon"
            shape="circle"
            aria-label="Notifications"
            className="size-9 hover:bg-primary/10 hover:[&_svg]:text-primary"
          >
            <Bell className="size-4.5!" />
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className="p-0 gap-0 sm:w-[500px] sm:max-w-none inset-5 start-auto h-auto rounded-lg [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="mb-0">
          <SheetTitle className="p-3">Notifications</SheetTitle>
        </SheetHeader>
        <SheetBody className="grow p-0">
          <ScrollArea className="h-[calc(100vh-10.5rem)]">
            <Tabs defaultValue={tabs[0]?.key || 'all'} className="w-full relative">
              <TabsList variant="line" className="w-full px-5 mb-5">
                {tabs.map((tab) => (
                  <TabsTrigger
                    key={tab.key}
                    value={tab.key}
                    className={tab.dot ? 'relative' : undefined}
                  >
                    {tab.label}
                    {tab.dot && (
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 absolute top-1 -end-1" />
                    )}
                  </TabsTrigger>
                ))}
                <div className="grow flex items-center justify-end">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        mode="icon"
                        className="mb-1"
                        aria-label="Notification Settings"
                      >
                        <Settings className="size-4.5!" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      className="w-44"
                      side="bottom"
                      align="end"
                    >
                      <DropdownMenuItem asChild>
                        <Link to={membersRoute}>
                          <Users /> Invite Users
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <Settings2 />
                          <span>Team Settings</span>
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                          <DropdownMenuSubContent className="w-44">
                            <DropdownMenuItem asChild>
                              <Link to={membersRoute}>
                                <Shield />
                                Find Members
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link to={settingsRoute}>
                                <Calendar /> Meetings
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link to={settingsRoute}>
                                <Shield /> Group Settings
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                      </DropdownMenuSub>
                      <DropdownMenuItem asChild>
                        <Link to={settingsRoute}>
                          <Shield /> Group Settings
                        </Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TabsList>

              {tabs.map((tab) => {
                const list = data[tab.key] || [];
                return (
                  <TabsContent
                    key={tab.key}
                    value={tab.key}
                    className="mt-0 pb-5"
                  >
                    <div className="flex flex-col gap-5">
                      {list.map((item, idx) => (
                        <Fragment key={item.id || idx}>
                          <NotificationItem
                            item={item}
                            onAction={onAction}
                            onReply={onReply}
                          />
                          {idx < list.length - 1 && (
                            <div className="border-b border-b-border" />
                          )}
                        </Fragment>
                      ))}
                    </div>
                  </TabsContent>
                );
              })}
            </Tabs>
          </ScrollArea>
        </SheetBody>
        <SheetFooter className="border-t border-border p-5 grid grid-cols-2 gap-2.5 sm:space-x-0">
          <Button variant="outline" onClick={onArchiveAll}>
            Archive all
          </Button>
          <Button variant="outline" onClick={onMarkAllRead}>
            Mark all as read
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
