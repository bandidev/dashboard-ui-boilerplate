import { useState } from 'react';
import {
  Calendar,
  CheckCheck,
  MoreVertical,
  Settings2,
  Shield,
  Upload,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toAbsoluteUrl } from '@/lib/helpers';
import { cn } from '@/lib/utils';
import { DEFAULT_CHAT_DATA } from '@/mocks';
import { AvatarGroup } from '@/components/common';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  AvatarIndicator,
  AvatarStatus,
} from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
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
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

export function ChatSheet({
  trigger,
  channel = DEFAULT_CHAT_DATA.channel,
  initialMessages = DEFAULT_CHAT_DATA.messages,
  joinRequest = DEFAULT_CHAT_DATA.joinRequest,
  currentUserAvatar = DEFAULT_CHAT_DATA.currentUserAvatar,
  routes = {},
  onSendMessage,
  onAcceptJoin,
  onDeclineJoin,
}) {
  const [messageInput, setMessageInput] = useState('');
  const [messages, setMessages] = useState(initialMessages);

  const membersRoute = routes.members || '#';
  const settingsRoute = routes.settings || '#';

  const handleSend = () => {
    const trimmed = messageInput.trim();
    if (!trimmed) return;
    const newMessage = {
      id: `msg-${Date.now()}`,
      avatar: currentUserAvatar,
      text: trimmed,
      time: 'Just now',
      read: false,
      out: true,
    };
    setMessages((prev) => [...prev, newMessage]);
    onSendMessage?.(newMessage);
    setMessageInput('');
  };

  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="p-0 gap-0 sm:w-[450px] sm:max-w-none inset-5 start-auto h-auto rounded-lg [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader>
          <div className="flex items-center justify-between p-3 border-b border-border">
            <SheetTitle>Chat</SheetTitle>
          </div>
          <div className="border-b border-border p-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-11 h-11 rounded-full bg-accent/60 border border-border flex items-center justify-center">
                  <img
                    src={toAbsoluteUrl(channel.logo)}
                    className="w-7 h-7"
                    alt={channel.name}
                  />
                </div>
                <div>
                  <Link
                    to="#"
                    className="text-sm font-semibold text-mono hover:text-blue-600"
                  >
                    {channel.name}
                  </Link>
                  {channel.subtitle && (
                    <span className="text-xs italic text-muted-foreground block">
                      {channel.subtitle}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {channel.members?.length > 0 && (
                  <AvatarGroup size="size-8" group={channel.members} />
                )}

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" mode="icon" size="sm">
                      <MoreVertical className="size-4!" />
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
            </div>
          </div>
        </SheetHeader>
        <SheetBody className="overflow-y-auto grow space-y-3.5">
          {messages.map((message, index) =>
            message.out ? (
              <div
                key={message.id || index}
                className="flex items-end justify-end gap-3 px-5"
              >
                <div className="flex flex-col gap-1">
                  <div className="bg-primary text-primary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-line">
                    {message.text}
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    <span className="text-xs text-secondary-foreground">
                      {message.time}
                    </span>
                    <CheckCheck
                      className={cn(
                        'w-4 h-4',
                        message.read
                          ? 'text-green-500'
                          : 'text-muted-foreground',
                      )}
                    />
                  </div>
                </div>
                <div className="relative">
                  <Avatar className="size-9">
                    <AvatarImage
                      src={toAbsoluteUrl(message.avatar || currentUserAvatar)}
                      alt=""
                    />
                    <AvatarFallback>CH</AvatarFallback>
                    <AvatarIndicator className="-end-2 -bottom-2">
                      <AvatarStatus variant="online" className="size-2.5" />
                    </AvatarIndicator>
                  </Avatar>
                </div>
              </div>
            ) : message.in ? (
              <div
                key={message.id || index}
                className="flex items-end gap-3 px-5"
              >
                <Avatar className="size-9">
                  <AvatarImage src={toAbsoluteUrl(message.avatar)} alt="" />
                  <AvatarFallback>CH</AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-1">
                  <div className="bg-accent/50 text-secondary-foreground text-sm font-medium p-3 rounded-lg shadow-xs whitespace-pre-line">
                    {message.text}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {message.time}
                  </span>
                </div>
              </div>
            ) : null,
          )}
        </SheetBody>
        <SheetFooter className="block p-0 sm:space-x-0">
          {joinRequest && (
            <div className="p-4 bg-accent/50 flex gap-2">
              <Avatar className="size-9">
                <AvatarImage
                  src={toAbsoluteUrl(joinRequest.avatar)}
                  alt={joinRequest.userName}
                />
                <AvatarFallback>CH</AvatarFallback>
                <AvatarIndicator className="-end-2 -bottom-2">
                  <AvatarStatus variant="online" className="size-2.5" />
                </AvatarIndicator>
              </Avatar>
              <div className="flex-1 flex items-center justify-between gap-0.5">
                <div className="flex flex-col">
                  <div className="inline-flex gap-1 text-sm">
                    <Link
                      to="#"
                      className="font-semibold text-mono hover:text-primary"
                    >
                      {joinRequest.userName}
                    </Link>
                    <span className="text-muted-foreground">
                      {joinRequest.message}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {joinRequest.meta}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onDeclineJoin?.(joinRequest)}
                  >
                    Decline
                  </Button>
                  <Button
                    size="sm"
                    variant="mono"
                    onClick={() => onAcceptJoin?.(joinRequest)}
                  >
                    Accept
                  </Button>
                </div>
              </div>
            </div>
          )}
          <div className="p-5 flex items-center gap-2 relative">
            <img
              src={toAbsoluteUrl(currentUserAvatar)}
              className="w-8 h-8 rounded-full absolute left-7 top-1/2 -translate-y-1/2"
              alt=""
            />

            <Input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSend();
              }}
              placeholder="Write a message..."
              className="w-full ps-12 pe-24 py-4 h-auto"
            />

            <div className="absolute end-7 top-1/2 -translate-y-1/2 flex gap-2">
              <Button size="sm" variant="ghost" mode="icon">
                <Upload className="size-4!" />
              </Button>
              <Button size="sm" variant="mono" onClick={handleSend}>
                Send
              </Button>
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
