# Contributing to NeruWake

Thank you for your interest in contributing to NeruWake! This document provides guidelines and instructions for contributors.

## Code of Conduct

By participating in this project, you agree to abide by our code of conduct:
- Be respectful and inclusive
- Focus on constructive feedback
- Help others learn and grow
- Follow professional communication standards

## Development Setup

### Prerequisites
- Node.js 18+ 
- TypeScript 4.9+
- VSCode with Extension Development tools
- Git

### Getting Started

1. **Fork and Clone**
   ```bash
   git clone https://github.com/your-username/neruwake.git
   cd neruwake
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Development Build**
   ```bash
   npm run watch
   ```

5. **Testing**
   ```bash
   npm test
   npm run lint
   ```

## Architecture Overview

### Clean Code Principles

The project follows strict clean code principles:

- **Single Responsibility**: Each class has one clear purpose
- **DRY (Don't Repeat Yourself)**: Common functionality is extracted
- **KISS (Keep It Simple, Stupid)**: Simple, readable implementations
- **OOP**: Proper encapsulation and inheritance

### Project Structure

```
src/
├── core/           # Core business logic
├── services/       # External service integrations  
├── models/         # Data models and types
├── repositories/   # Data access layer
├── utils/          # Utility functions
├── ui/             # User interface components
└── test/           # Test utilities and suites
```

### Design Patterns

- **Singleton**: ConfigurationManager, SessionManager
- **Repository**: Data access abstraction
- **Service Layer**: External API integrations
- **Observer**: Event-driven architecture
- **Factory**: Model creation and management

## Contribution Guidelines

### Commit Message Convention

Use conventional commits with the following format:

```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
feat(session): add idle detection with configurable timeout
fix(github): resolve rate limit handling for API calls
docs(readme): update installation instructions
refactor(models): improve session model encapsulation
test(core): add unit tests for language tracking
chore(deps): update TypeScript to version 5.0
```

### Code Style

- Use TypeScript strict mode
- Follow ESLint configuration
- Write descriptive variable and function names
- Add JSDoc comments for public methods
- Keep functions small and focused
- Use meaningful file and directory names

### Testing Requirements

All contributions must include appropriate tests:

```typescript
// Example test structure
describe('SessionManager', () => {
  it('should start tracking session correctly', () => {
    // Arrange
    const manager = SessionManager.getInstance();
    
    // Act
    const session = manager.startSession('test-user');
    
    // Assert
    expect(session).toBeDefined();
    expect(manager.getIsTracking()).toBe(true);
  });
});
```

### Pull Request Process

1. **Create Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Implement Changes**
   - Follow coding standards
   - Add comprehensive tests
   - Update documentation
   - Ensure all tests pass

3. **Commit Changes**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

4. **Push and Create PR**
   ```bash
   git push origin feature/your-feature-name
   ```
   - Create pull request on GitHub
   - Provide clear description
   - Link related issues
   - Request review

### Review Process

All submissions require code review:

- **Automated Checks**: CI/CD pipeline must pass
- **Code Quality**: Adherence to standards and patterns
- **Functionality**: Features work as expected
- **Documentation**: Changes are documented
- **Testing**: Adequate test coverage

## Feature Development

### Adding New Features

1. **Design Phase**
   - Create issue with feature proposal
   - Discuss architecture approach
   - Define acceptance criteria
   - Consider backward compatibility

2. **Implementation Phase**
   - Follow existing patterns
   - Maintain clean architecture
   - Add comprehensive error handling
   - Include logging for debugging

3. **Testing Phase**
   - Unit tests for core logic
   - Integration tests for services
   - Manual testing in VSCode
   - Performance considerations

### Bug Fixes

1. **Reproduction**
   - Create test case reproducing the bug
   - Identify root cause
   - Document findings in issue

2. **Fix Implementation**
   - Minimal, focused changes
   - Preserve existing functionality
   - Add regression tests
   - Update documentation if needed

## Documentation Standards

### Code Documentation

```typescript
/**
 * Brief description of the class/function
 * 
 * Longer description if needed, explaining the purpose,
 * usage patterns, and any important considerations.
 * 
 * @param paramName Description of parameter
 * @returns Description of return value
 * @throws Description of possible exceptions
 * 
 * @example
 * ```typescript
 * const manager = SessionManager.getInstance();
 * const session = manager.startSession('user-id');
 * ```
 */
```

### README Updates

When adding features, update relevant sections:
- Features list
- Configuration options
- Usage examples
- API documentation

## Security Considerations

### Sensitive Data

- Never commit secrets or tokens
- Use environment variables
- Encrypt sensitive data in storage
- Follow OWASP guidelines

### Input Validation

- Validate all user inputs
- Sanitize data before storage
- Use TypeScript types for safety
- Handle edge cases gracefully

## Performance Guidelines

### Memory Management

- Dispose of resources properly
- Use weak references where appropriate
- Implement caching strategies
- Monitor memory usage in tests

### Async Operations

- Use proper error handling
- Implement timeouts
- Consider rate limiting
- Optimize database queries

## Release Process

### Version Management

Follow semantic versioning (semver):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Checklist

- [ ] All tests pass
- [ ] Documentation updated
- [ ] Changelog updated
- [ ] Version bumped
- [ ] Extension package created
- [ ] GitHub release created

## Community

### Getting Help

- **Issues**: GitHub Issues for bugs and features
- **Discussions**: GitHub Discussions for questions
- **Documentation**: Wiki for detailed guides

### Communication

- Be professional and respectful
- Provide clear, actionable feedback
- Help newcomers learn the codebase
- Share knowledge and best practices

## Recognition

Contributors will be recognized in:
- AUTHORS file
- Release notes
- Project documentation
- Annual contributor highlights

Thank you for contributing to NeruWake! Your efforts help make coding time tracking better for developers worldwide.
