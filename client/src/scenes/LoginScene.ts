import Phaser from 'phaser';
import { auth, setToken } from '../api/client.js';

export class LoginScene extends Phaser.Scene {
  private usernameInput!: HTMLInputElement;
  private passwordInput!: HTMLInputElement;
  private statusText!: Phaser.GameObjects.Text;
  private titleText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'LoginScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor('#1a1a2e');

    this.titleText = this.add.text(450, 100, 'Harvest Haven', {
      fontSize: '48px',
      color: '#4a90d9',
      fontFamily: 'Arial',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(450, 160, 'Farming Simulation Game', {
      fontSize: '18px',
      color: '#888',
      fontFamily: 'Arial',
    }).setOrigin(0.5);

    this.createInputs();
    this.createButtons();
  }

  private createInputs() {
    const style = {
      width: '240px',
      padding: '8px 12px',
      fontSize: '16px',
      border: '1px solid #4a90d9',
      borderRadius: '4px',
      background: '#2d2d44',
      color: '#fff',
      outline: 'none',
      fontFamily: 'Arial',
    } as const;

    this.usernameInput = this.createDomInput(450, 250, 'Username', style);
    this.passwordInput = this.createDomInput(450, 310, 'Password', style);
    this.passwordInput.type = 'password';

    this.statusText = this.add.text(450, 380, '', {
      fontSize: '14px',
      color: '#ff6b6b',
      fontFamily: 'Arial',
    }).setOrigin(0.5);
  }

  private createDomInput(x: number, y: number, placeholder: string, style: Record<string, any>): HTMLInputElement {
    const input = document.createElement('input');
    input.placeholder = placeholder;
    Object.assign(input.style, style);
    this.add.dom(x, y, input);
    return input;
  }

  private createButtons() {
    const loginBtn = this.add.image(450, 440, 'btn').setInteractive({ useHandCursor: true });
    this.add.text(450, 440, 'Login', { fontSize: '16px', color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5);

    loginBtn.on('pointerdown', () => this.handleLogin());

    const registerBtn = this.add.image(450, 500, 'btn').setInteractive({ useHandCursor: true });
    this.add.text(450, 500, 'Register', { fontSize: '16px', color: '#fff', fontFamily: 'Arial' }).setOrigin(0.5);

    registerBtn.on('pointerdown', () => this.handleRegister());

    this.input.keyboard!.on('keydown-ENTER', () => this.handleLogin());
  }

  private async handleLogin() {
    const username = this.usernameInput.value.trim();
    const password = this.passwordInput.value.trim();

    if (!username || !password) {
      this.statusText.setText('Please fill in all fields');
      return;
    }

    try {
      this.statusText.setColor('#ffd700');
      this.statusText.setText('Logging in...');
      const res = await auth.login(username, password);
      setToken(res.token);
      this.scene.start('GameScene');
    } catch (err: any) {
      this.statusText.setColor('#ff6b6b');
      this.statusText.setText(err.message || 'Login failed');
    }
  }

  private async handleRegister() {
    const username = this.usernameInput.value.trim();
    const password = this.passwordInput.value.trim();

    if (!username || !password) {
      this.statusText.setText('Please fill in all fields');
      return;
    }

    try {
      this.statusText.setColor('#ffd700');
      this.statusText.setText('Creating account...');
      const res = await auth.register(username, password);
      setToken(res.token);
      this.scene.start('GameScene');
    } catch (err: any) {
      this.statusText.setColor('#ff6b6b');
      this.statusText.setText(err.message || 'Registration failed');
    }
  }
}
