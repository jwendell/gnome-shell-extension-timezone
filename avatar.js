import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';

import {AvatarCache} from './avatarCache.js';

const AVATAR_ICON_SIZE = 70;
// A little wider than the photo, so most names fit under it unshortened.
const PERSON_WIDTH = 86;

export class Avatar {
    constructor(person, extension) {
        this._person = person;
        this._extension = extension;
        this._destroyed = false;

        const scaleFactor = St.ThemeContext.get_for_stage(global.stage).scale_factor;

        // Photo on top, the name always shown below it, the city on hover.
        this.actor = new St.BoxLayout({
            track_hover: true,
            reactive: true,
            can_focus: true,
            vertical: true,
            width: PERSON_WIDTH * scaleFactor,
            style_class: 'tzi-person',
        });

        this._photo = new St.Bin({
            width: AVATAR_ICON_SIZE * scaleFactor,
            height: AVATAR_ICON_SIZE * scaleFactor,
            x_align: Clutter.ActorAlign.CENTER,
            style_class: 'tzi-avatar-main-box',
        });
        if (!this._person.avatar)
            this._photo.child = new St.Icon({icon_name: 'avatar-default-symbolic', icon_size: 40});
        this.actor.add_child(this._photo);

        this._nameLabel = new St.Label({
            style_class: 'tzi-avatar-name',
            x_align: Clutter.ActorAlign.CENTER,
        });
        this._nameLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.actor.add_child(this._nameLabel);

        // Hidden with opacity rather than visibility, so its line stays
        // reserved and the people below don't move when it appears.
        this._cityLabel = new St.Label({
            style_class: 'tzi-avatar-city',
            x_align: Clutter.ActorAlign.CENTER,
            opacity: 0,
        });
        this._cityLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
        this.actor.add_child(this._cityLabel);

        this.actor.connect('notify::hover', () => {
            this._cityLabel.opacity = this.actor.hover ? 255 : 0;
        });

        this._cache = new AvatarCache(person, extension);

        this._updateInfo();
        this._person.connectObject('changed',
            () => this._updateInfo(), this.actor);

        this.actor.connect('destroy', () => this._onDestroy());
    }

    _onDestroy() {
        this._destroyed = true;
        this._person.disconnectObject(this.actor);
        this._cache = null;
    }

    _updateInfo() {
        this._nameLabel.text = this._person.getName();
        this._cityLabel.text = this._person.city || '';

        this._cache.fetchAvatar(success => {
            if (success && !this._destroyed)
                this._setBackground();
        });
    }

    _setBackground() {
        const filename = this._cache.getFilename();
        if (GLib.file_test(filename, GLib.FileTest.EXISTS)) {
            const uri = filename.startsWith('file://') ? filename : `file://${filename}`;
            this._photo.style = `background-image: url("${uri}")`;
            this._photo.child = null;
        }
    }
}
