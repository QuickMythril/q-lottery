import { Avatar, Stack, Tooltip } from '@mui/material';

export function qdnThumbnailUrl(args: {
  name: string;
  identifier?: string;
  service?: string;
}): string {
  const service = args.service ?? 'THUMBNAIL';
  const identifier = args.identifier ?? 'qortal_avatar';
  return `/arbitrary/${encodeURIComponent(service)}/${encodeURIComponent(args.name)}/${encodeURIComponent(identifier)}`;
}

export function AccountIdentity(props: {
  address?: string;
  name?: string;
  avatarSize?: number;
}) {
  const { address, name, avatarSize = 20 } = props;
  if (!address) return <span>—</span>;

  const label = name || address;
  const avatarSrc = name ? qdnThumbnailUrl({ name }) : undefined;
  const initial = name ? String(name).slice(0, 1).toUpperCase() : undefined;

  const content = (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      sx={{ display: 'inline-flex' }}
    >
      {name ? (
        <Avatar
          src={avatarSrc}
          alt={name}
          sx={{ width: avatarSize, height: avatarSize, fontSize: 12 }}
        >
          {initial}
        </Avatar>
      ) : null}
      <span>{label}</span>
    </Stack>
  );

  return (
    <Tooltip title={address}>
      <span>{content}</span>
    </Tooltip>
  );
}

export default AccountIdentity;

