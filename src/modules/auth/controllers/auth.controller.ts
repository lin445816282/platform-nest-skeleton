// @ts-nocheck

import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiHeader,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '@nestjs/passport';
import { Request as ExpressRequest } from 'express';
import { Result } from '../../../common/interfaces/result.interface';
import { Audit } from '../../../common/decorators/audit.decorator';
import { Public } from '../../../common/decorators/audit.decorator';
import { AuthService } from '../services/auth.service';
import {
  LoginDto,
  LoginResponseDto,
  RefreshTokenDto,
  LogoutDto,
} from '../dtos/login.dto';
import {
  CreateUserDto,
  UpdateUserDto,
  ChangePasswordDto,
  ResetPasswordDto,
  ForgotPasswordDto,
  UserResponseDto,
} from '../dtos/user.dto';

@ApiTags('Auth')
@Controller('auth')
@UseInterceptors(ClassSerializerInterceptor)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 300 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '闁烩偓鍔嶉崺娑㈡儌鐠囪尙绉�',
    description: '濞达綀娉曢弫銈夋偨閵婏箑鐓曢柛锟�?閻庨潧妫涢悥婊堟儌鐠囪尙绉块柨娑樻湰閺侇噣骞愭稉鐡糀濡ょ姴鐭侀惁锟�',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闁谎嗩嚙缂嶅秹骞嬮幇顒€顫�',
    type: LoginResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: '闁烩偓鍔嶉崺娑㈠触瀹ュ棗鐏楅悗闈涙閻栨粓鏌ㄥ▎鎺濆殩',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: '閻犳劧闄勯崺娑氭偖椤愶附鏁氶悗瑙勭閸ㄣ劑宕戝⿰鍛殢',
  })
  @ApiResponse({
    status: HttpStatus.TOO_MANY_REQUESTS,
    description: '闁谎嗩嚙缂嶅秶浜稿┑濠勬Ц閺夆晛娲ｇ花顒侊紣閹寸姷鐣�',
  })
  @Audit({ action: '闁烩偓鍔嶉崺娑㈡儌鐠囪尙绉�', sensitive: true })
  async login(
    @Body() loginDto: LoginDto,
    @Request() req: ExpressRequest,
  ): Promise<Result<LoginResponseDto>> {
    const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const result = await this.authService.login(loginDto, ip as string);
    return Result.success(result);
  }

  @Post('refresh')
  @Public()
  @UseGuards(AuthGuard('jwt-refresh'))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '闁告帡鏀遍弻澶綾cess Token',
    description: '濞达綀娉曢弫顥竐fresh Token闁告帡鏀遍弻澶綾cess Token',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闁告帡鏀遍弻濠囧箣閹邦剙顫�',
    type: LoginResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Refresh Token闁哄啰濮甸弲銉╁箣閺嶎剛绠栭柡锟�?',
  })
  @Audit({ action: '闁告帡鏀遍弻濂ken' })
  async refreshToken(
    @Request() req: ExpressRequest,
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<Result<LoginResponseDto>> {
    const user = req.user as any;
    const result = await this.authService.refreshTokens(
      user.userId,
      user.tokenId,
      user.deviceId,
    );
    return Result.success(result);
  }

  @Post('logout')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '闁烩偓鍔嶉崺娑㈡儌鐠囨彃姣�',
    description: '闁谎嗩嚙閸ゎ叀銇愰幘鍐差枀濞村吋淇洪惁浠嬪箣閺嶃劌顣查柡鍫濐槼椤旀洘寰�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: LogoutDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闁谎嗩嚙閸ゎ參骞嬮幇顒€顫�',
  })
  @Audit({ action: '闁烩偓鍔嶉崺娑㈡儌鐠囨彃姣�' })
  async logout(
    @Request() req: ExpressRequest,
    @Body() logoutDto: LogoutDto,
  ): Promise<Result<void>> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const user = req.user as any;
    
    await this.authService.logout(user.id, token, logoutDto.logoutAll);
    return Result.success();
  }

  @Get('profile')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({
    summary: '闁兼儳鍢茶ぐ鍥亹閹惧啿顤呴柣鈧妽閸╂稒绌遍埄鍐х礀',
    description: '闁兼儳鍢茶ぐ鍥ь啅閼碱剚顏㈢憸鐗堟礈閺併倝骞嬫搴㈢暠閻犲浄濡囩划蹇旂┍閳╁啩绱栭柨娑樿嫰鐎垫﹢骞忛鍐炬健闁艰褰冮幏浼村级閸愵喗顎�',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闁兼儳鍢茶ぐ鍥箣閹邦剙顫�',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: '闁哄牜浜濆鍧楀级?',
  })
  @Audit({ action: '闁哄被鍎冲﹢鍛▔椤忓啯鐪介悹褍瀚弸锟�' })
  async getProfile(@Request() req: ExpressRequest): Promise<Result<UserResponseDto>> {
    const user = req.user as any;
    return Result.success(user);
  }

  @Post('register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: '闁烩偓鍔嶉崺娑樷枖閵娿儱鏂€',
    description: '闁告帗绋戠紓鎾诲棘閹殿喗鏆忛柟瀵告焿婢跺嫰骞�?',
  })
  @ApiBody({ type: CreateUserDto })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: '婵炲鍔岄崬浠嬪箣閹邦剙顫�',
    type: UserResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '闁烩偓鍔嶉崺娑㈠触瀹ュ棗鐏楅梺顓у枤椤斿牆顔忛幓鎺旀憼闁革拷?',
  })
  @Audit({ action: '闁烩偓鍔嶉崺娑樷枖閵娿儱鏂€', sensitive: true })
  async register(@Body() createUserDto: CreateUserDto): Promise<Result<UserResponseDto>> {
    const user = await this.authService.createUser(createUserDto);
    
    const userResponse: UserResponseDto = {
      id: user.id,
      username: user.username,
      email: user.email,
      phone: user.phone,
      realName: user.realName,
      avatarUrl: user.avatarUrl,
      status: user.status,
      lastLoginAt: user.lastLoginAt,
      lastLoginIp: user.lastLoginIp,
      mfaEnabled: user.mfaEnabled,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      roles: [],
      permissions: [],
    };

    return Result.success(userResponse);
  }

  @Post('change-password')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '濞ｅ浂鍠楅弫鑲┾偓闈涙閻栵拷',
    description: '濞ｅ浂鍠楅弫鑹般亹閹惧啿顤呴柣鈧妽閸╂盯鎯冮崟顐ゆ闁伙拷?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiBody({ type: ChangePasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閻庨潧妫涢悥婊勭┍椤旇姤鏆柟瀛樺姇婵拷',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: '鐟滅増鎸告晶鐘碘偓闈涙閻栨粓鏌ㄥ▎鎺濆殩',
  })
  @Audit({ action: '濞ｅ浂鍠楅弫鑲┾偓闈涙閻栵拷', sensitive: true })
  async changePassword(
    @Request() req: ExpressRequest,
    @Body() changePasswordDto: ChangePasswordDto,
  ): Promise<Result<void>> {
    const user = req.user as any;
    await this.authService.changePassword(user.id, changePasswordDto);
    return Result.success();
  }

  @Post('forgot-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '闊洦枪椤斿洨鈧潧妫涢悥锟�',
    description: '闁告瑦鍨块埀顑跨閻︽垿鎯嶆笟鈧崳鍝ョ磾椤曗偓閸嬫牗绂�?',
  })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闂佹彃绉堕悿鍡涙焽椤旂粯顐界€瑰憡褰冭ぐ鍌炴焻?',
  })
  @Audit({ action: '閻犲洭鏀遍惇浼存煂瀹ュ洨鏋傞悗闈涙閻栵拷' })
  async forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto): Promise<Result<void>> {
    return Result.success();
  }

  @Post('reset-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '闂佹彃绉堕悿鍡欌偓闈涙閻栵拷',
    description: '濞达綀娉曢弫銈夋煂瀹ュ洨鏋傚ù鐘€楁晶婵堟媼閸撗呮瀭闁哄倹婢橀惁鎴︽儘?',
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: '閻庨潧妫涢悥婊堟煂瀹ュ洨鏋傞柟瀛樺姇婵拷',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: '闂佹彃绉堕悿鍡樼閵堝洤顤傞柡鍐У閺呫儵骞嬮弽褍鍤掗弶鈺佹处濠€锟�',
  })
  @Audit({ action: '闂佹彃绉堕悿鍡欌偓闈涙閻栵拷', sensitive: true })
  async resetPassword(@Body() resetPasswordDto: ResetPasswordDto): Promise<Result<void>> {
    return Result.success();
  }

  @Get('sessions')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({
    summary: '闁兼儳鍢茶ぐ鍥儌鐠囪尙绉垮ù鍏间亢閻︼拷',
    description: '闁兼儳鍢茶ぐ鍥亹閹惧啿顤呴柣鈧妽閸╂盯鎯冮崟顒€顣查柡鍫濐槹濡炶法鎹勯崘褏绐楅悹锟�?',
  })
  @ApiBearerAuth('BearerAuth')
  @ApiResponse({
    status: HttpStatus.OK,
    description: '闁兼儳鍢茶ぐ鍥箣閹邦剙顫�',
  })
  @Audit({ action: '闁哄被鍎冲﹢鍛存儌鐠囪尙绉垮ù鍏间亢閻︼拷' })
  async getSessions(@Request() req: ExpressRequest): Promise<Result<any>> {
    const user = req.user as any;
    
    const sessions = [];
    
    return Result.success(sessions);
  }
}
