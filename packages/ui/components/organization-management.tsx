"use client";

import { useOrganizationMutation, useOrganizations } from '@karrio/hooks/organization';
import { OrganizationForm } from './organization-form';
import { TeamTable } from './team-table';
import { InviteMemberDialog } from './invite-member-dialog';
import { NotificationType } from '@karrio/types';
import { Notify } from '../core/components/notifier';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Separator } from './ui/separator';
import { Users } from 'lucide-react';
import { useContext } from 'react';

export function OrganizationManagement() {
  const { notify } = useContext(Notify);
  const mutation = useOrganizationMutation();
  const { organization } = useOrganizations();

  const handleUpdateName = async (name: string) => {
    try {
      await mutation.updateOrganization.mutateAsync({
        id: organization?.id as string,
        name,
      });
      notify({
        type: NotificationType.success,
        message: 'Name der Organisation erfolgreich aktualisiert!'
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Name der Organisation konnte nicht aktualisiert werden'
      });
      throw error;
    }
  };

  const handleInviteMembers = async (emails: string[]) => {
    try {
      await mutation.sendOrganizationInvites.mutateAsync({
        org_id: organization?.id as string,
        emails,
        redirect_url: `${window.location.origin}/accept-invite`,
        roles: [],
      });
      notify({
        type: NotificationType.success,
        message: `Einladungs-E-Mail${emails.length > 1 ? 's' : ''} erfolgreich gesendet!`
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Einladungen konnten nicht gesendet werden'
      });
      throw error;
    }
  };

  const handleRemoveInvitation = async (id: string) => {
    try {
      await mutation.deleteOrganizationInvitation.mutateAsync({ id });
      notify({
        type: NotificationType.success,
        message: 'Einladung erfolgreich entfernt!'
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Einladung konnte nicht entfernt werden'
      });
    }
  };

  const handleRemoveMember = async (userId: string) => {
    try {
      await mutation.removeOrganizationMember.mutateAsync({
        org_id: organization?.id as string,
        user_id: userId,
      });
      notify({
        type: NotificationType.success,
        message: 'Mitglied erfolgreich entfernt!'
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Mitglied konnte nicht entfernt werden'
      });
    }
  };

  const handleToggleMemberStatus = async (userId: string, isActive: boolean) => {
    try {
      await mutation.updateMemberStatus.mutateAsync({
        org_id: organization?.id as string,
        user_id: userId,
        is_active: isActive,
      });
      notify({
        type: NotificationType.success,
        message: `Mitglied erfolgreich ${isActive ? 'aktiviert' : 'gesperrt'}!`
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || `Mitglied konnte nicht ${isActive ? 'aktiviert' : 'gesperrt'} werden`
      });
    }
  };

  const handleResendInvitation = async (invitationId: string) => {
    try {
      await mutation.resendOrganizationInvite.mutateAsync({
        invitation_id: invitationId,
        redirect_url: `${window.location.origin}/accept-invite`,
      });
      notify({
        type: NotificationType.success,
        message: 'Einladung erfolgreich erneut gesendet!'
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Einladung konnte nicht erneut gesendet werden'
      });
    }
  };

  const handleUpdateRole = async (userId: string, roles: string[]) => {
    try {
      await mutation.setOrganizationUserRoles.mutateAsync({
        org_id: organization?.id as string,
        user_id: userId,
        roles: roles as any, // Convert to the expected enum type
      });
      notify({
        type: NotificationType.success,
        message: 'Benutzerrolle erfolgreich aktualisiert!'
      });
    } catch (error: any) {
      notify({
        type: NotificationType.error,
        message: error.message || 'Benutzerrolle konnte nicht aktualisiert werden'
      });
    }
  };

  if (!organization) {
    return null;
  }

  const isCurrentUserAdmin = Boolean(organization.current_user?.is_admin || organization.current_user?.is_owner);

  return (
    <div className="space-y-8">
      {/* Organization Settings */}
      <OrganizationForm
        initialName={organization.name}
        onSave={handleUpdateName}
        isLoading={mutation.updateOrganization.isLoading}
      />

      {/* Team Management */}
      <Card className="border shadow-none">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team
              </CardTitle>
              <CardDescription>
                Teammitglieder Ihrer Organisation und deren Berechtigungen verwalten.
              </CardDescription>
            </div>
            {isCurrentUserAdmin && (
              <InviteMemberDialog
                onInvite={handleInviteMembers}
                isLoading={mutation.sendOrganizationInvites.isLoading}
              />
            )}
          </div>
        </CardHeader>
        <CardContent>
          <TeamTable
            members={organization.members || []}
            currentUserEmail={organization.current_user?.email || ''}
            isCurrentUserAdmin={isCurrentUserAdmin}
            onRemoveInvitation={handleRemoveInvitation}
            onRemoveMember={handleRemoveMember}
            onToggleMemberStatus={handleToggleMemberStatus}
            onResendInvitation={handleResendInvitation}
            onUpdateRole={handleUpdateRole}
          />
        </CardContent>
      </Card>
    </div>
  );
}
