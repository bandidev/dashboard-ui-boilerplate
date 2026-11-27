import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CircleHelp,
  Clock,
  Download,
  ExternalLink,
  Gift,
  Keyboard,
  LogOut,
  Moon,
  Settings,
  Sun,
  User,
  VolumeX,
} from 'lucide-react';
import { toAbsoluteUrl } from '@/lib/helpers';
import { DEFAULT_USER } from '@/mocks';
import { useAuth } from '@/providers/auth';
import { useTheme } from '@/providers/theme-provider';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  AvatarIndicator,
  AvatarStatus,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function UserDropdownMenu({
  user: propUser,
  routes = {},
  onLogout,
  onStatusChange,
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const { user: authUser, logout } = useAuth();
  const user = propUser || authUser || DEFAULT_USER;
  const navigate = useNavigate();
  const [status, setStatus] = useState(user.status || 'Online');
  const isDark = resolvedTheme === 'dark';

  const handleToggleStatus = () => {
    const nextStatus = status === 'Online' ? 'Busy' : 'Online';
    setStatus(nextStatus);
    onStatusChange?.(nextStatus);
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      logout();
      if (routes.login) {
        navigate(routes.login);
      }
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="cursor-pointer" aria-label="User menu">
        <Avatar className="size-7">
          <AvatarImage
            src={toAbsoluteUrl(user.avatar)}
            alt={user.alt || user.name}
          />
          <AvatarFallback>{user.triggerFallback || 'CH'}</AvatarFallback>
          <AvatarIndicator className="-end-2 -top-2">
            <AvatarStatus variant="online" className="size-2.5" />
          </AvatarIndicator>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="w-64"
        side="bottom"
        align="end"
        sideOffset={11}
      >
        <div className="flex items-center gap-3 p-3">
          <Avatar>
            <AvatarImage
              src={toAbsoluteUrl(user.avatar)}
              alt={user.alt || user.name}
            />
            <AvatarFallback>{user.headerFallback || 'S'}</AvatarFallback>
            <AvatarIndicator className="-end-1.5 -top-1.5">
              <AvatarStatus variant="online" className="size-2.5" />
            </AvatarIndicator>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">
              {user.name}
            </span>
            <span className="text-xs text-muted-foreground">{status}</span>
          </div>
        </div>

        <DropdownMenuItem
          onClick={handleToggleStatus}
          className="cursor-pointer py-1 rounded-md border border-border hover:bg-muted"
        >
          <Clock />
          <span>Set status</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <VolumeX />
            <span>Mute notifications</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="w-48">
            <DropdownMenuItem>For 30 minutes</DropdownMenuItem>
            <DropdownMenuItem>For 1 hour</DropdownMenuItem>
            <DropdownMenuItem>For 4 hours</DropdownMenuItem>
            <DropdownMenuItem>Until tomorrow</DropdownMenuItem>
            <DropdownMenuItem>Until next week</DropdownMenuItem>
            <DropdownMenuItem>Custom date and time</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuItem
          onClick={() => routes.profile && navigate(routes.profile)}
        >
          <User />
          <span>Profile</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => routes.settings && navigate(routes.settings)}
        >
          <Settings />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => routes.notifications && navigate(routes.notifications)}
        >
          <Bell />
          <span>Notification settings</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => setTheme(isDark ? 'light' : 'dark')}>
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem>
          <Keyboard />
          <span>Keyboard shortcuts</span>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Gift />
          <span>Referrals</span>
          <Badge variant="info" appearance="light" className="ms-auto">
            New
          </Badge>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Download />
          <span>Download apps</span>
          <ExternalLink className="size-3 ms-auto" />
        </DropdownMenuItem>
        <DropdownMenuItem>
          <CircleHelp />
          <span>Help</span>
          <ExternalLink className="size-3 ms-auto" />
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={handleLogout}>
          <LogOut />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
