import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  if (!isRecord(_input)) {
    throw httpError(400, 'Activity input is required');
  }

  const { userId, teamId, type, minutes } = _input;
  if (!isValidObjectId(userId) || !isValidObjectId(teamId)) {
    throw httpError(400, 'Valid userId and teamId are required');
  }
  if (typeof type !== 'string' || type.trim() === '' ||
      typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'Valid type and minutes are required');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  if (!isRecord(_input)) {
    throw httpError(400, 'Team input is required');
  }

  const { name, mascot, members } = _input;
  if (typeof name !== 'string' || name.trim() === '') {
    throw httpError(400, 'Team name is required');
  }
  if (typeof mascot !== 'string' || mascot.trim() === '') {
    throw httpError(400, 'Team mascot is required');
  }

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (members !== undefined) {
    if (!Array.isArray(members) || !members.every(isValidObjectId)) {
      throw httpError(400, 'Team members must be valid ObjectIds');
    }
    memberIds = await Promise.all(members.map(async (memberId) => {
      const member = await User.findById(memberId).lean();
      if (!member) throw httpError(404, 'Team member not found');
      return member._id;
    }));
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = new Map<string, number>();

  for (const activity of await Activity.find().lean()) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) =>
      right.totalPoints - left.totalPoints ||
      left.teamName.localeCompare(right.teamName)
    )
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail }).lean();
  if (!user) {
    throw httpError(404, 'User not found');
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const recentFocus = recentActivity?.type === 'strength'
    ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'walk'
      ? 'endurance'
      : user.fitnessGoal;

  const focus = typeof recentFocus === 'string' && recentFocus.trim()
    ? recentFocus.trim()
    : user.fitnessGoal;

  const match = await Workout.findOne({ focus }).lean();
  const selected = match ?? await Workout.findOne().lean();
  if (!selected) return [];

  const reason = recentActivity
    ? `Matches ${recentActivity.type} activity and ${focus} goal`
    : `Matches ${focus} fitness goal`;

  return [{ ...selected, reason }];
}

export { User };
